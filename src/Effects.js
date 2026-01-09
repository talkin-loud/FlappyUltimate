export class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.life = 1.0;
        this.decay = Math.random() * 0.03 + 0.02;
        this.size = Math.floor(Math.random() * 4) + 3;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
        this.size -= 0.1;
    }

    draw(ctx) {
        if (this.life > 0 && this.size > 0) {
            ctx.globalAlpha = Math.max(0, this.life);
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, Math.max(0, this.size), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
    }
}

export class FloatingText {
    constructor(x, y, text, color = '#FFD700') {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 30; // frames
        this.yVel = -2;
        this.opacity = 1.0;
    }

    update() {
        this.y += this.yVel;
        this.life--;
        this.opacity = Math.max(0, this.life / 30);
    }

    draw(ctx) {
        if (this.life > 0) {
            ctx.save();
            ctx.globalAlpha = this.opacity;
            ctx.font = 'bold 20px Outfit, sans-serif';
            ctx.textAlign = 'center';

            // Shadow
            ctx.fillStyle = 'black';
            ctx.fillText(this.text, this.x + 2, this.y + 2);

            // Text
            ctx.fillStyle = this.color;
            ctx.fillText(this.text, this.x, this.y);
            ctx.restore();
        }
    }
}
