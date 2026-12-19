import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import EmailOpt from '../models/emailOtpSchema.js';
import { sendOtpNotification } from './bookingNotifications.js';

const OPT_TTL_MINUTES = 10; // OTP time to live in minutes
const MAX_ATTEMPTS = 5; // Maximum number of OTP attempts

const normalizeEmail = (email = " ") => email.toLowerCase().trim();

const createCode = () => crypto.randomInt(100000, 999999).toString(); // Generate a random 6-digit code

export const requestEmailOpt = async ({ email, purpose }) => {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
        throw new Error('Email is required');
    }

    const code = createCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + OPT_TTL_MINUTES * 60 * 1000); // Set expiration time

    await EmailOpt.deleteMany({ email: normalizedEmail, purpose, consumeAt: null }); // Remove any existing OTP for the same email and purpose

    const record = await EmailOpt.create({
        email: normalizedEmail,
        purpose,
        codeHash,
        expiresAt,
        attempts: 0,
    });

    try {
        await sendOtpNotification({ email: normalizedEmail, code, purpose }); // Send the OTP to the user's email
    } catch (error) {
        await EmailOpt.deleteOne({ _id: record._id });
        throw error;
    }

    return { sent: true, email: normalizedEmail, expiresInMinutes: OPT_TTL_MINUTES };
}

export const verifyEmailOpt = async ({ email, purpose, code, consume = false }) => {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || code === undefined || code === null || String(code).trim() === "") {
        return { verified: false, reason: 'Email and OTP are required' };
    }

    const record = await EmailOpt.findOne({
        email: normalizedEmail, purpose, consumeAt: null
    }).sort({ createdAt: -1 }); // Find the latest unconsumed OTP record

    if (!record) {
        return {
            verified: false,
            reason: 'No active OTP found. Request one first using POST /api/auth/register/request-otp.',
        };
    }

    if (record.expiresAt <= new Date()) {
        return { verified: false, reason: 'OTP has expired. Request a new one.' };
    }

    if(record.attempts >= MAX_ATTEMPTS) {
        return { verified: false, reason: 'Too many OTP attempts. Request a new OTP.' };
    }

    const isMatch = await bcrypt.compare(String(code).trim(), record.codeHash);
    if(!isMatch) {
        record.attempts = (record.attempts || 0) + 1;
        await record.save();
        return { verified: false, reason: 'Invalid OTP. Please try again.' };
    }

    if(consume) {
        record.consumeAt = new Date();
        await record.save();
    }

    return { verified: true, email: normalizedEmail };
}