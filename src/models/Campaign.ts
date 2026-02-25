import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICampaign extends Document {
    title: string;
    description: string;
    goal: number;
    raised: number;
    image: string;
    walletAddress: string;
    category: string;
    endDate: string;
    organizer: string;
    location: string;
    beneficiaries?: number;
    verified?: boolean;
    tags?: string[];
    representativeName?: string;
    representativeRole?: string;
    representativePhoto?: string;
    ownerWallet: string; // Solana wallet of the user who created the campaign
    createdAt: Date;
    updatedAt: Date;
}

const CampaignSchema = new Schema<ICampaign>(
    {
        title: { type: String, required: true },
        description: { type: String, required: true },
        goal: { type: Number, required: true },
        raised: { type: Number, required: true, default: 0 },
        image: { type: String, required: true },
        walletAddress: { type: String, required: true },
        category: { type: String, required: true },
        endDate: { type: String, required: true },
        organizer: { type: String, required: true },
        location: { type: String, required: true },
        beneficiaries: { type: Number },
        verified: { type: Boolean, default: false },
        tags: [{ type: String }],
        representativeName: { type: String },
        representativeRole: { type: String },
        representativePhoto: { type: String },
        ownerWallet: { type: String, required: true },
    },
    {
        timestamps: true,
    }
);

export const Campaign: Model<ICampaign> =
    mongoose.models.Campaign || mongoose.model<ICampaign>('Campaign', CampaignSchema);

