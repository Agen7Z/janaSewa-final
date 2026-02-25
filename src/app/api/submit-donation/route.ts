import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';
import { Campaign } from '@/models/Campaign';
import { Donation } from '@/models/Donation';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {
            campaignId,
            donorWallet,
            donorName,
            donorMessage,
            amountSol,
            txSignature,
            isAnonymous,
        } = body;

        if (!campaignId || !donorWallet || !amountSol || !txSignature) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        await connectMongo();

        const campaign = await Campaign.findById(campaignId);
        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        const donation = await Donation.create({
            campaignId: campaign._id,
            donorWallet,
            donorName: isAnonymous ? null : donorName || null,
            donorMessage: donorMessage || null,
            amountSol,
            txSignature,
            isAnonymous: isAnonymous || false,
        });

        // Increment raised amount for the campaign
        campaign.raised += amountSol;
        await campaign.save();

        return NextResponse.json({
            success: true,
            donationId: donation._id.toString(),
            newRaisedTotal: campaign.raised,
        });
    } catch (error) {
        console.error('Submit donation error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

