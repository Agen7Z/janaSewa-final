import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';
import { Campaign } from '@/models/Campaign';

const VALID_CATEGORIES = [
    'Humanitarian', 'Healthcare', 'Health', 'Education', 'Technology',
    'Infrastructure', 'Environment', 'Agriculture', 'Women Empowerment',
    'Culture', 'Energy', 'Livelihood', 'Business', 'Animal Welfare',
    'Housing', 'Accessibility',
];

function sanitize(value: unknown): string {
    if (typeof value !== 'string') return '';
    return value.trim();
}

function isValidSolanaAddress(address: string): boolean {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
}

export async function POST(request: NextRequest) {
    try {
        const contentType = request.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
            return NextResponse.json(
                { error: 'Content-Type must be application/json' },
                { status: 415 }
            );
        }

        let body: Record<string, unknown>;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: 'Invalid JSON body' },
                { status: 400 }
            );
        }

        // Pull out fields from the existing FundraiserForm payload
        const organizationName = sanitize(body.organizationName);
        const representativeName = sanitize(body.representativeName);
        const description = typeof body.description === 'string' ? body.description.trim() : '';
        const walletAddress = sanitize(body.walletAddress);
        const ownerWallet = sanitize(body.ownerWallet) || walletAddress;
        const eventDate = sanitize(body.eventDate);
        const locationAddress = sanitize(body.locationAddress);
        const category = sanitize(body.category || 'Humanitarian');
        const goalAmount = typeof body.goalAmount === 'number'
            ? body.goalAmount
            : parseFloat(String(body.goalAmount || 0)) || 0;

        const fieldErrors: Record<string, string> = {};

        if (!organizationName) fieldErrors.organizationName = 'Organization name is required';
        if (!representativeName) fieldErrors.representativeName = 'Representative name is required';
        if (!description) fieldErrors.description = 'Description is required';
        if (!walletAddress) fieldErrors.walletAddress = 'Wallet address is required';
        else if (!isValidSolanaAddress(walletAddress)) fieldErrors.walletAddress = 'Invalid Solana wallet address format';
        if (!eventDate) fieldErrors.eventDate = 'Event date is required';
        if (!locationAddress) fieldErrors.locationAddress = 'Location address is required';
        if (!category) fieldErrors.category = 'Category is required';
        else if (!VALID_CATEGORIES.includes(category)) fieldErrors.category = 'Invalid category';
        if (goalAmount <= 0) fieldErrors.goalAmount = 'Goal amount must be greater than 0';

        if (Object.keys(fieldErrors).length > 0) {
            return NextResponse.json(
                { error: 'Validation failed', fieldErrors },
                { status: 400 }
            );
        }

        await connectMongo();

        // Map form fields into the simpler Campaign shape used by the UI
        const newCampaign = await Campaign.create({
            title: organizationName,
            description,
            goal: goalAmount,
            raised: 0,
            // Simple placeholder image for user-created campaigns
            image: 'https://images.unsplash.com/photo-1674788325730-25f58337b918?w=800&h=600&fit=crop',
            walletAddress,
            category,
            endDate: eventDate,
            organizer: organizationName,
            location: locationAddress,
            verified: false,
            ownerWallet,
            representativeName: representativeName || undefined,
        });

        return NextResponse.json({
            success: true,
            campaignId: newCampaign._id.toString(),
            message: 'Campaign created successfully',
        }, { status: 201 });
    } catch (error) {
        console.error('Submit campaign error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

