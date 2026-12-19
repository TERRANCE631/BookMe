import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },
        slug: {
            type: String,
            required: true,
            trim: true,
            unique: true,
            lowercase: true,
        },
        businessName: {
            type: String,
            default: '',
            trim: true
        },
        brandName: {
            type: String,
            enum: ['emerald', 'indigo', 'rose', 'amber', 'slate'],
            default: 'emerald',
        },
        brandAccent: {
            type: String,
            default: '#047857',
        },
        timezone: {
            type: String,
            default: 'South Africa'
        },
        googleRefreshToken: {
            type: String,
            default: 'South Africa'
        },
        googleCalendarConnected: {
            type: Boolean,
            default: false,
        },
        googleCalendarId: {
            type: String,
            default: 'primary',
        },
        payoutDetails: {
            accountHolderName: {
                type: String,
                default: '',
                trim: true,
            },
            bankName: {
                type: String,
                default: '',
                trim: true,
            },
            accountLast4: {
                type: String,
                default: '',
            },
            ifsc: {
                type: String,
                default: '',
                trim: true,
                uppercase: true,
            },
            upId: {
                type: String,
                default: '',
                trim: true,
            },
            isComplite: {
                type: Boolean,
                default: false,
            },
            updateAt: {
                type: Date,
            }
        }
    },
    { timestamps: true }
);

const User = mongoose.model('User', userSchema)

export default User;