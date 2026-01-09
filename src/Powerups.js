export class ShieldOrb {
    constructor(canvas) {
        this.canvas = canvas;
        this.x = canvas.width + Math.random() * 400 + 100;
        this.y = Math.random() * (canvas.height - 200) + 100;
        this.size = 20;
        this.angle = 0;
        this.active = true;
    }

    move(speed) {
        this.x -= speed;
        this.angle += 0.1;
        this.y += Math.sin(this.angle) * 0.5;
    }

    draw(ctx) {
        if (!this.active) return;

        // Orb
        ctx.beginPath();
        ctx.fillStyle = '#00BFFF'; // Deep Sky Blue
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();

        // Inner
        ctx.beginPath();
        ctx.fillStyle = '#FFFFFF';
        ctx.arc(this.x, this.y, this.size - 5, 0, Math.PI * 2);
        ctx.fill();

        // 'S'
        ctx.fillStyle = '#00BFFF';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', this.x, this.y);
    }

    getBounds() {
        return {
            x: this.x - this.size,
            y: this.y - this.size,
            width: this.size * 2,
            height: this.size * 2
        };
    }
}
