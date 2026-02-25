import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';
import { Campaign } from '@/models/Campaign';
import campaignsData from '@/app/lib/campaigns.json';

function mapCampaign(c: any) {
    return {
        id: c._id.toString(),
        title: c.title,
        description: c.description,
        goal: c.goal,
        raised: c.raised,
        image: c.image,
        walletAddress: c.walletAddress,
        category: c.category,
        endDate: c.endDate,
        organizer: c.organizer,
        location: c.location,
        beneficiaries: c.beneficiaries ?? undefined,
        verified: c.verified ?? false,
        tags: c.tags ?? [],
        representativeName: c.representativeName ?? undefined,
        representativeRole: c.representativeRole ?? undefined,
        representativePhoto: c.representativePhoto ?? undefined,
        ownerWallet: c.ownerWallet,
    };
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const ownerWallet = searchParams.get("ownerWallet");

        // If ownerWallet is provided, return only that user's campaigns (from Mongo)
        if (ownerWallet?.trim()) {
            try {
                await connectMongo();
                const userCampaigns = await Campaign.find({ ownerWallet: ownerWallet.trim() })
                    .sort({ createdAt: -1 })
                    .lean();
                const mapped = userCampaigns.map(mapCampaign);
                return NextResponse.json({ campaigns: mapped });
            } catch (dbError) {
                console.warn("[campaigns] MongoDB error for owner filter:", dbError);
                return NextResponse.json({ campaigns: [] });
            }
        }

        // Always serve static campaigns
        const staticCampaigns = campaignsData as any[];

        // Try to load dynamic campaigns from MongoDB
        try {
            await connectMongo();
            const dynamicCampaigns = await Campaign.find().sort({ createdAt: -1 }).lean();

            const mappedDynamic = dynamicCampaigns.map(mapCampaign);

            return NextResponse.json({
                campaigns: [...staticCampaigns, ...mappedDynamic],
            });
        } catch (dbError) {
            console.warn('[campaigns] MongoDB not available, serving static campaigns only:', dbError);
            return NextResponse.json({
                campaigns: staticCampaigns,
            });
        }
    } catch (error) {
        console.error('Get campaigns error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const contentType = request.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
            return NextResponse.json(
                { error: 'Content-Type must be application/json' },
                { status: 415 }
            );
        }

        const body = await request.json();
        const id = typeof body.id === 'string' ? body.id.trim() : '';
        const ownerWallet = typeof body.ownerWallet === 'string' ? body.ownerWallet.trim() : '';

        if (!id || !ownerWallet) {
            return NextResponse.json(
                { error: 'id and ownerWallet are required' },
                { status: 400 }
            );
        }

        await connectMongo();
        const campaign = await Campaign.findById(id);
        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        if (campaign.ownerWallet !== ownerWallet) {
            return NextResponse.json({ error: 'Not authorized to delete this campaign' }, { status: 403 });
        }

        if (campaign.raised >= campaign.goal) {
            return NextResponse.json(
                { error: 'Cannot delete a campaign that has already reached its goal' },
                { status: 400 }
            );
        }

        await campaign.deleteOne();

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete campaign error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const contentType = request.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
            return NextResponse.json(
                { error: 'Content-Type must be application/json' },
                { status: 415 }
            );
        }

        const body = await request.json();
        const id = typeof body.id === 'string' ? body.id.trim() : '';
        const ownerWallet = typeof body.ownerWallet === 'string' ? body.ownerWallet.trim() : '';

        if (!id || !ownerWallet) {
            return NextResponse.json(
                { error: 'id and ownerWallet are required' },
                { status: 400 }
            );
        }

        await connectMongo();
        const campaign = await Campaign.findById(id);
        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        if (campaign.ownerWallet !== ownerWallet) {
            return NextResponse.json({ error: 'Not authorized to edit this campaign' }, { status: 403 });
        }

        if (campaign.raised >= campaign.goal) {
            return NextResponse.json(
                { error: 'Cannot edit a campaign that has already reached its goal' },
                { status: 400 }
            );
        }

        const updates: Record<string, unknown> = {};

        if (typeof body.title === 'string' && body.title.trim()) {
            updates.title = body.title.trim();
        }
        if (typeof body.description === 'string' && body.description.trim()) {
            updates.description = body.description.trim();
        }
        if (typeof body.goal === 'number' && body.goal > 0) {
            updates.goal = body.goal;
        }

        Object.assign(campaign, updates);
        await campaign.save();

        return NextResponse.json({
            success: true,
            campaign: mapCampaign(campaign),
        });
    } catch (error) {
        console.error('Update campaign error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

