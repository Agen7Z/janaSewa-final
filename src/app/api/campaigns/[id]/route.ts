import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';
import { Campaign } from '@/models/Campaign';

interface Params {
    params: { id: string };
}

export async function PUT(request: NextRequest, { params }: Params) {
    try {
        const { id } = params;
        const body = await request.json();

        await connectMongo();

        const allowedFields = ['title', 'description', 'goal', 'location', 'category', 'endDate'];
        const update: Record<string, unknown> = {};

        for (const key of allowedFields) {
            if (body[key] !== undefined) {
                update[key] = body[key];
            }
        }

        const campaign = await Campaign.findByIdAndUpdate(id, update, { new: true }).lean();
        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            campaign: {
                id: campaign._id.toString(),
                title: campaign.title,
                description: campaign.description,
                goal: campaign.goal,
                raised: campaign.raised,
                image: campaign.image,
                walletAddress: campaign.walletAddress,
                category: campaign.category,
                endDate: campaign.endDate,
                organizer: campaign.organizer,
                location: campaign.location,
            },
        });
    } catch (error) {
        console.error('Update campaign error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
    try {
        const { id } = params;
        await connectMongo();

        const result = await Campaign.findByIdAndDelete(id);
        if (!result) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete campaign error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

