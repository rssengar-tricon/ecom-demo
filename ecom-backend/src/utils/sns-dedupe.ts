export class SnsDedupe {
    private processedIds: Set<string>;
    private readonly ttlMs: number;
    private readonly maxSize: number;

    constructor(ttlMs: number = 10 * 60 * 1000, maxSize: number = 1000) {
        this.processedIds = new Set();
        this.ttlMs = ttlMs;
        this.maxSize = maxSize;
    }

    /**
     * Checks if a message ID has already been processed.
     * If not, adds it to the set and schedules removal after TTL.
     * @returns true if the message is a duplicate, false otherwise.
     */
    isDuplicate(messageId: string): boolean {
        if (this.processedIds.has(messageId)) {
            return true;
        }

        // Prevent memory leak if volume is high
        if (this.processedIds.size >= this.maxSize) {
            const firstValue = this.processedIds.values().next().value;
            if (firstValue) this.processedIds.delete(firstValue);
        }

        this.processedIds.add(messageId);

        // Auto-expire
        setTimeout(() => {
            this.processedIds.delete(messageId);
        }, this.ttlMs);

        return false;
    }
}
