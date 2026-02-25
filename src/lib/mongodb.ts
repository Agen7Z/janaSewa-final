import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || '';

if (!MONGODB_URI) {
    // We don't throw here to avoid crashing at build,
    // but API routes will surface a clear error if used without configuring MongoDB.
    console.warn(
        '[mongodb] MONGODB_URI is not set. Add it to your environment variables to enable database features.'
    );
}

interface Cached {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

declare global {
    // eslint-disable-next-line no-var
    var _mongooseCache: Cached | undefined;
}

const cached: Cached = global._mongooseCache || { conn: null, promise: null };

if (!global._mongooseCache) {
    global._mongooseCache = cached;
}

export async function connectMongo() {
    if (cached.conn) {
        return cached.conn;
    }

    if (!MONGODB_URI) {
        throw new Error('MONGODB_URI is not set. Please configure your MongoDB connection string.');
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(MONGODB_URI, {
                bufferCommands: false,
            })
            .then((mongooseInstance) => mongooseInstance);
    }

    cached.conn = await cached.promise;
    return cached.conn;
}

