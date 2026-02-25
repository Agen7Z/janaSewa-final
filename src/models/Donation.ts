import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IDonation extends Document {
    campaignId: mongoose.Types.ObjectId;
    donorWallet: string;
    donorName?: string | null;
    donorMessage?: string | null;
    amountSol: number;
    txSignature: string;
    isAnonymous: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const DonationSchema = new Schema<IDonation>(
    {
        campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true },
        donorWallet: { type: String, required: true },
        donorName: { type: String },
        donorMessage: { type: String },
        amountSol: { type: Number, required: true },
        txSignature: { type: String, required: true },
        isAnonymous: { type: Boolean, default: false },
    },
    {
        timestamps: true,
    }
);

export const Donation: Model<IDonation> =
    mongoose.models.Donation || mongoose.model<IDonation>('Donation', DonationSchema);

