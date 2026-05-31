class AncientMetalCraft {
    constructor(params) {
        const { grooveDepth, grooveWidth, grooveShape, wireDiameter, wireMaterial } = params;
        this.grooveDepth = grooveDepth;
        this.grooveWidth = grooveWidth;
        this.grooveShape = grooveShape;
        this.wireDiameter = wireDiameter;
        this.wireMaterial = wireMaterial;

        this.ratio = wireDiameter / grooveWidth;
        this.depthRatio = grooveDepth / wireDiameter;

        this.firmness = 0;
        this.flatness = 0;
        this.stress = 0;
        this.friction = 0;
        this.baseCracked = false;
        this.crackSeverity = 0;
    }

    evaluate() {
        this.embeddingMechanics();
        this.baseFracture();
        this.surfaceFlatness();
        this.materialAdjust();
        this.clampAll();
        return this.result();
    }

    embeddingMechanics() {
        const { ratio, depthRatio, grooveShape } = this;
        const r = Math.min(ratio, 1);
        const d = Math.min(depthRatio, 1);

        const shapes = {
            v: { firmBase: 0.2, firmRatio: 0.35, firmDepth: 0.45, fricBase: 0.15, fricRatio: 0.35, fricDepth: 0.15 },
            u: { firmBase: 0.25, firmRatio: 0.3, firmDepth: 0.4, fricBase: 0.2, fricRatio: 0.35, fricDepth: 0.2 },
            dovetail: { firmBase: 0.5, firmRatio: 0.25, firmDepth: 0.35, fricBase: 0.45, fricRatio: 0.25, fricDepth: 0.2 }
        };
        const s = shapes[grooveShape] || shapes.u;

        this.firmness = s.firmBase + s.firmRatio * r + s.firmDepth * d;
        this.friction = s.fricBase + s.fricRatio * r + s.fricDepth * d;

        if (depthRatio < 0.3) {
            this.firmness *= 0.2;
            this.friction *= 0.3;
        } else if (depthRatio < 0.5) {
            this.firmness *= 0.5;
            this.friction *= 0.6;
        } else if (depthRatio < 0.7) {
            this.firmness *= 0.8;
            this.friction *= 0.85;
        }

        if (ratio > 1.3) {
            this.stress = 0.5 + 0.2 * Math.min((ratio - 1.3) / 0.1, 1);
            this.firmness = Math.min(1, this.firmness + 0.05);
        } else if (ratio > 0.9) {
            this.stress = 0.1 + 0.4 * (ratio - 0.9) / 0.4;
            this.firmness = Math.min(1, this.firmness + 0.08);
        } else {
            this.stress = 0.05 * ratio;
        }
    }

    baseFracture() {
        const { ratio } = this;

        if (ratio > 1.6) {
            this.stress = 1.0;
            this.baseCracked = true;
            this.crackSeverity = 2;
            this.firmness *= 0.15;
            this.friction *= 0.2;
        } else if (ratio > 1.4) {
            this.stress = 0.7 + 0.3 * (ratio - 1.4) / 0.2;
            this.baseCracked = true;
            this.crackSeverity = 1;
            this.firmness *= 0.3;
            this.friction *= 0.4;
        }
    }

    surfaceFlatness() {
        const { grooveDepth, wireDiameter, depthRatio } = this;

        if (grooveDepth >= wireDiameter * 0.95 && grooveDepth <= wireDiameter * 1.15) {
            this.flatness = 0.85 + 0.15 * (1 - Math.abs(grooveDepth - wireDiameter * 1.05) / (wireDiameter * 0.2));
        } else if (grooveDepth >= wireDiameter * 0.8 && grooveDepth <= wireDiameter * 1.5) {
            this.flatness = 0.55 + 0.3 * (1 - Math.abs(grooveDepth - wireDiameter * 1.05) / (wireDiameter * 0.7));
        } else if (grooveDepth > wireDiameter * 1.5) {
            this.flatness = Math.max(0, 0.5 - 0.4 * (grooveDepth - wireDiameter * 1.5) / wireDiameter);
        } else {
            this.flatness = Math.max(0, 0.45 - 0.45 * (wireDiameter * 0.8 - grooveDepth) / (wireDiameter * 0.8));
        }

        if (this.baseCracked) {
            this.flatness *= 0.5;
        }
    }

    materialAdjust() {
        if (this.wireMaterial === 'gold') {
            this.firmness *= 0.93;
            this.flatness *= 1.08;
        } else {
            this.firmness *= 1.05;
            this.flatness *= 0.95;
        }
    }

    clampAll() {
        this.firmness = Math.max(0, Math.min(1, this.firmness));
        this.flatness = Math.max(0, Math.min(1, this.flatness));
        this.stress = Math.max(0, Math.min(1, this.stress));
        this.friction = Math.max(0, Math.min(1, this.friction));
    }

    result() {
        return {
            firmness: this.firmness,
            flatness: this.flatness,
            stress: this.stress,
            friction: this.friction,
            depthRatio: this.depthRatio,
            ratio: this.ratio,
            baseCracked: this.baseCracked,
            crackSeverity: this.crackSeverity
        };
    }

    qualityData(name) {
        return {
            version: '1.0',
            craft_name: name,
            evaluated_at: new Date().toISOString(),
            metrics: {
                firmness: +this.firmness.toFixed(4),
                flatness: +this.flatness.toFixed(4),
                stress: +this.stress.toFixed(4),
                friction: +this.friction.toFixed(4)
            },
            surface_quality: {
                wire_groove_ratio: +this.ratio.toFixed(4),
                depth_ratio: +this.depthRatio.toFixed(4),
                base_cracked: this.baseCracked,
                crack_severity: this.crackSeverity,
                roughness_estimate: +(1 - this.flatness).toFixed(4)
            },
            craft_parameters: {
                groove_depth: this.grooveDepth,
                groove_width: this.grooveWidth,
                groove_shape: this.grooveShape,
                wire_diameter: this.wireDiameter,
                wire_material: this.wireMaterial
            },
            pass_status: !this.baseCracked && this.firmness > 0.3 && this.flatness > 0.4
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AncientMetalCraft;
}
