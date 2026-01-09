export class Bird {
    constructor(canvas) {
        this.canvas = canvas;
        this.x = 80;
        this.y = canvas.height / 2;
        this.velocity = 0;
        this.gravity = 0.40 * (60 / 60);
        this.jumpStrength = -7.0;
        this.size = 36;
        this.angle = 0;

        // Flappy Ultimate Characters
        this.characters = [
            { name: "Simon", color: "#32CD32" }, // Lime Green
            { name: "James", color: "#1E90FF" }, // Dodger Blue
            { name: "Daniel", color: "#FF4500" }, // Orange Red
            { name: "Alisa", color: "#FF69B4" }   // Hot Pink
        ];
        this.charIndex = 0;
        this.updateCharacterInfo();

        // Mechanics
        this.hasShield = false;
        this.trail = [];
        this.wingTimer = 0;
        this.wingUp = false;
    }

    updateCharacterInfo() {
        const char = this.characters[this.charIndex];
        this.name = char.name;
        this.color = char.color;
    }

    reset() {
        this.y = this.canvas.height / 2;
        this.velocity = 0;
        this.angle = 0;
        this.hasShield = false;
        this.trail = [];
    }

    jump() {
        this.velocity = this.jumpStrength;
        this.angle = 20;
        this.wingUp = true;
    }

    update() {
        this.velocity += this.gravity;
        this.y += this.velocity;

        // Trail logic
        this.trail.push({ x: this.x + 15, y: this.y + 15 });
        if (this.trail.length > 10) {
            this.trail.shift();
        }

        // Rotation
        if (this.velocity > 0) {
            this.angle -= 3;
            if (this.angle < -90) this.angle = -90;
        }

        // Wing Animation
        this.wingTimer++;
        if (this.wingTimer > 4) {
            this.wingUp = !this.wingUp;
            this.wingTimer = 0;
        }

        // Floor Clamp (Visual only, collision handled in main)
        if (this.y > this.canvas.height - this.size) {
            this.y = this.canvas.height - this.size;
        }
    }

    cycleColor(direction) {
        if (direction === 'next') {
            this.charIndex = (this.charIndex + 1) % this.characters.length;
        } else {
            this.charIndex = (this.charIndex - 1 + this.characters.length) % this.characters.length;
        }
        this.updateCharacterInfo();
        return this.name;
    }

    draw(ctx) {
        const centerX = this.x + this.size / 2;
        const centerY = this.y + this.size / 2;

        // Draw Trail
        if (this.trail.length > 2) {
            ctx.beginPath();
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 3;
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
            ctx.lineWidth = 1; // reset
        }

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(-(this.angle * Math.PI) / 180); // Python uses counter-clockwise positive? or pygame rotate is diff. Fixed sign.

        // Shield
        if (this.hasShield) {
            ctx.beginPath();
            ctx.strokeStyle = '#00BFFF'; // Blue
            ctx.lineWidth = 2;
            ctx.arc(0, 0, this.size / 2 + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 1;
        }

        // Body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
        ctx.fill();

        // Border
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Eye
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(10, -5, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.stroke();

        // Pupil
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(12, -5, 3, 0, Math.PI * 2);
        ctx.fill();

        // Wing
        const wingY = this.wingUp ? 5 : -3;
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.ellipse(-5, wingY, 12, 8, 0, 0, Math.PI * 2); // RadiusX/Y swapped? 12, 8
        ctx.fill();
        ctx.stroke();

        // Beak
        ctx.fillStyle = '#FF8C00'; // Dark Orange
        ctx.beginPath();
        ctx.moveTo(12, 5);
        ctx.lineTo(24, 10);
        ctx.lineTo(12, 15);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.size,
            height: this.size
        };
    }
}
