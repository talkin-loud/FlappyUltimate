export class Pipe {
    constructor(canvas, x, palette, prevTopHeight = null) {
        this.canvas = canvas;
        this.x = x;
        this.width = 64;
        this.passed = false;
        this.palette = palette;
        this.hit = false; // For shield interaction

        // Type generation
        const rng = Math.random() * 100;
        if (rng > 90) this.type = "MAGIC";
        else if (rng > 80) this.type = "RED";
        else this.type = "NORMAL";

        // Setup Dimensions
        this.gap = 170;

        if (this.type === "RED") {
            // Red pipes are just a big block at bottom with a warp zone
            this.topHeight = 0; // No top pipe
            this.bottomRectH = 150;
            this.bottomY = this.canvas.height - 150; // Fixed from bottom

            // Warp Zone (small gap above ground)
            this.warpZone = {
                x: this.x + 10,
                y: this.canvas.height - 150,
                width: 40,
                height: 10
            };
            // Bottom Pipe solid part
            this.bottomPipeRect = {
                x: this.x,
                y: this.canvas.height - 150,
                width: this.width,
                height: 150
            };
            // For the next pipe, assume a low start (opened near ground) is safe
            this.effectiveTop = 200;
        } else {
            const minHeight = 50;
            const maxPipeHeight = this.canvas.height - this.gap - minHeight - 50;

            let tHeight;
            if (prevTopHeight !== null) {
                // Smart Generation: Clamp to +/- 200px of previous
                const maxChange = 200;
                const minH = Math.max(minHeight, prevTopHeight - maxChange);
                const maxH = Math.min(maxPipeHeight, prevTopHeight + maxChange);
                tHeight = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
            } else {
                tHeight = Math.floor(Math.random() * (maxPipeHeight - minHeight + 1)) + minHeight;
            }

            this.topHeight = tHeight;
            this.bottomY = this.topHeight + this.gap;
            this.effectiveTop = this.topHeight;
        }
    }

    update(speed) {
        this.x -= speed;
        if (this.warpZone) {
            this.warpZone.x = this.x + 10;
            this.bottomPipeRect.x = this.x;
        }
    }

    draw(ctx) {
        let color = this.palette.pipe;
        let highlight = this.palette.highlight;

        if (this.type === "MAGIC") {
            color = '#9400D3'; // Dark Violet
            highlight = '#B450F0';
        } else if (this.type === "RED") {
            color = '#DC143C'; // Crimson
            highlight = '#FF6464';
        }

        if (this.hit) color = '#C8C8C8'; // Grayed out

        // Draw Top (if not RED)
        if (this.type !== "RED") {
            this.drawPipeSegment(ctx, this.x, 0, this.width, this.topHeight, 'top', color, highlight);
        }

        // Draw Bottom
        const bottomH = this.canvas.height - this.bottomY - 50; // -50 ground
        if (this.type === "RED") {
            this.drawPipeSegment(ctx, this.x, this.bottomY, this.width, 150, 'bottom', color, highlight);
        } else {
            this.drawPipeSegment(ctx, this.x, this.bottomY, this.width, bottomH, 'bottom', color, highlight);
        }

        // Draw Warp Marker
        if (this.type === "RED") {
            const centerX = this.x + this.width / 2;
            const y = this.bottomY - 10;
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.moveTo(centerX, y);
            ctx.lineTo(centerX - 15, y - 20);
            ctx.lineTo(centerX + 15, y - 20);
            ctx.fill();
        }
    }

    drawPipeSegment(ctx, x, y, w, h, type, color, highlight) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);

        // Highlight
        ctx.fillStyle = highlight;
        ctx.fillRect(x + 10, y, 10, h);

        // Border
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        // Rim
        const rimHeight = 24;
        const rimX = x - 4;
        const rimW = w + 8;
        let rimY = type === 'top' ? y + h - rimHeight : y;

        ctx.fillStyle = color;
        ctx.fillRect(rimX, rimY, rimW, rimHeight);

        // Rim Highlight
        ctx.fillStyle = highlight;
        ctx.fillRect(rimX + 14, rimY, 10, rimHeight);

        ctx.strokeRect(rimX, rimY, rimW, rimHeight);
    }

    isOffScreen() {
        return this.x + this.width < -100;
    }

    // Returns: 'NONE', 'CRASH', 'WARP'
    checkCollision(birdBounds) {
        if (this.hit) return 'NONE'; // Ghosted pipe

        // Helper for AABB
        const intersect = (r1, r2) => {
            return !(r2.x > r1.x + r1.width ||
                r2.x + r2.width < r1.x ||
                r2.y > r1.y + r1.height ||
                r2.y + r2.height < r1.y);
        };

        const birdRect = birdBounds;

        if (this.type === "RED") {
            // Check Warp Zone
            const warpRect = this.warpZone;

            // Check Bottom Pipe
            const pipeRect = this.bottomPipeRect;

            // Logic: If in warp zone, WARP. If in pipe but not warp zone, CRASH.

            if (intersect(birdRect, warpRect)) {
                return 'WARP';
            }

            if (intersect(birdRect, pipeRect)) {
                return 'CRASH';
            }
        } else {
            // Normal/Magic
            const topRect = { x: this.x, y: 0, width: this.width, height: this.topHeight };
            const botRect = { x: this.x, y: this.bottomY, width: this.width, height: 1000 };

            if (intersect(birdRect, topRect) || intersect(birdRect, botRect)) {
                return 'CRASH';
            }
        }
        return 'NONE';
    }
}
