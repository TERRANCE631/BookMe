import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { requestEmailOpt, verifyEmailOpt } from "../utils/emailOpt.js";
import slugify from "../utils/slug.js";

const createToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

const toUserResponse = (user) => {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        slug: user.slug,
        businessName: user.businessName,
        businessDescription: user.businessDescription,
        brandTheme: user.brandTheme,
        brandAccent: user.brandAccent,
        timezone: user.timezone,
        googleCalendarConnected: user.googleCalendarConnected,
        googleCalendarId: user.googleCalendarId,
        payoutDetails: user.payoutDetails,
        stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    }
};

export const registerUser = async (req, res) => {
    try {
        const { name, email, password, businessName, timezone } = req.body;
        const emailOtp = req.body.emailOtp ?? req.body.otp ?? req.body.code;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required" });
        }

        const normalizedEmail = email.toLowerCase().trim();
        if (!emailOtp) {
            return res.status(400).json({ message: "Email OTP is required" });
        }
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(400).json({ message: "Email already in use" });
        }

        const otpResult = await verifyEmailOpt({
            email: normalizedEmail,
            purpose: "registration",
            code: emailOtp,
            consume: true,
        });

        if (!otpResult.verified) {
            return res.status(400).json({ message: otpResult.reason || "Invalid or expired email OTP" });
        }
        const baseSlug = slugify(businessName || name) || "business";
        let finalSlug = baseSlug;
        let counter = 1;

        while (await User.findOne({ slug: finalSlug })) {
            finalSlug = `${baseSlug}-${counter}`;
            counter += 1;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            slug: finalSlug,
            businessName: businessName || " ",
            timezone: timezone || "South Africa Standard Time",
        })

        const token = createToken(user._id);
        res.status(201).json({ message: "Registered Successfully", token, user: toUserResponse(user) });

    }
    catch (error) {
        res.status(500).json({ message: "Error registering user", error: error.message });
    }
};

export const requestRegistrationOTP = async (req, res) => {
    try {
        const { email } = req.body;
        const normalizedEmail = email?.toLowerCase().trim();

        if (!normalizedEmail) {
            return res.status(400).json({ message: "Email is required" });
        };

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({ message: "Email already in use" });
        };

        const result = await requestEmailOpt({ email: normalizedEmail, purpose: "registration" });
        res.status(200).json({ message: "OTP sent successfully", ...result });

    } catch (error) {
        res.status(500).json({ message: "Error requesting registration OTP", error: error.message });
    }
};

export const verifyRegistrationOTP = async (req, res) => {
    try {
        const { email } = req.body;
        const emailOtp = req.body.emailOtp ?? req.body.otp ?? req.body.code;
        const normalizedEmail = email?.toLowerCase().trim();

        if (!normalizedEmail || !emailOtp) {
            return res.status(400).json({ message: "Email and OTP are required" });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({ message: "Email already in use" });
        }

        const otpResult = await verifyEmailOpt({
            email: normalizedEmail,
            purpose: "registration",
            code: emailOtp,
            consume: false,
        });

        if (!otpResult.verified) {
            return res.status(400).json({ message: otpResult.reason || "Invalid or expired email OTP" });
        }

        res.status(200).json({ message: "OTP verified successfully" });

    } catch (error) {
        res.status(500).json({ message: "Error verifying registration OTP", error: error.message });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        // Generate JWT token or perform other login logic here
        const token = createToken(user._id);
        res.json({
            message: "Login successful",
            token,
            user: toUserResponse(user),
        });
    } catch (error) {
        res.status(500).json({ message: "Error logging in user", error: error.message });
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");

        if (!user) {
            return res.status(404).json({ message: 'User not found' })
        }

        res.json({ user: toUserResponse(user) })
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message })
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { businessName, businessDescription, timezone, brandTheme, brandAccent } = req.body;

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (businessName !== undefined) user.businessName = businessName;
        if (businessDescription !== undefined) user.businessDescription = businessDescription;
        if (timezone !== undefined) user.timezone = timezone;
        if (brandTheme !== undefined) user.brandTheme = brandTheme;
        if (brandAccent !== undefined) user.brandAccent = brandAccent;

        const baseSlug = slugify(user.businessName || user.name) || 'business';
        let finalSlug = baseSlug;
        let counter = 1;

        while (await User.findOne({ slug: finalSlug, _id: { $ne: user._id } })) {
            finalSlug = `${baseSlug}-${counter}`;
            counter += 1;
        }

        user.slug = finalSlug;

        await user.save();

        res.json({
            message: 'Profile updated successfully',
            user: toUserResponse(user),
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};