const express = require('express');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');
const AncientMetalCraft = require('./public/craft-framework.js');

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const DB_PATH = path.join(__dirname, 'data', 'jinyin_cuo.db');

let db = null;

const REFERENCE_CRAFTS = [
    {
        name: '战国·错金银云纹铜鼎',
        groove_depth: 1.2, groove_width: 1.5, groove_shape: 'u',
        wire_diameter: 1.2, wire_material: 'gold',
        pattern_type: 'curve', pattern_density: 4,
        firmness: 0.75, flatness: 0.82, stress: 0.2, friction: 0.68,
        quality_data: JSON.stringify({
            version: '1.0', era: '战国', artifact: '云纹铜鼎',
            evaluated_at: new Date().toISOString(),
            metrics: { firmness: 0.75, flatness: 0.82, stress: 0.2, friction: 0.68 },
            surface_quality: { wire_groove_ratio: 0.8, depth_ratio: 1.0, base_cracked: false, roughness_estimate: 0.18 },
            craft_parameters: { groove_depth: 1.2, groove_width: 1.5, groove_shape: 'u', wire_diameter: 1.2, wire_material: 'gold' },
            pass_status: true
        }),
        snapshot: ''
    },
    {
        name: '西汉·错金银鸟篆文壶',
        groove_depth: 1.0, groove_width: 1.2, groove_shape: 'v',
        wire_diameter: 1.0, wire_material: 'silver',
        pattern_type: 'curve', pattern_density: 5,
        firmness: 0.68, flatness: 0.78, stress: 0.25, friction: 0.62,
        quality_data: JSON.stringify({
            version: '1.0', era: '西汉', artifact: '鸟篆文壶',
            evaluated_at: new Date().toISOString(),
            metrics: { firmness: 0.68, flatness: 0.78, stress: 0.25, friction: 0.62 },
            surface_quality: { wire_groove_ratio: 0.833, depth_ratio: 1.0, base_cracked: false, roughness_estimate: 0.22 },
            craft_parameters: { groove_depth: 1.0, groove_width: 1.2, groove_shape: 'v', wire_diameter: 1.0, wire_material: 'silver' },
            pass_status: true
        }),
        snapshot: ''
    },
    {
        name: '春秋·错金嵌松石剑',
        groove_depth: 0.8, groove_width: 0.9, groove_shape: 'dovetail',
        wire_diameter: 0.8, wire_material: 'gold',
        pattern_type: 'geometric', pattern_density: 4,
        firmness: 0.92, flatness: 0.85, stress: 0.18, friction: 0.82,
        quality_data: JSON.stringify({
            version: '1.0', era: '春秋', artifact: '嵌松石剑',
            evaluated_at: new Date().toISOString(),
            metrics: { firmness: 0.92, flatness: 0.85, stress: 0.18, friction: 0.82 },
            surface_quality: { wire_groove_ratio: 0.889, depth_ratio: 1.0, base_cracked: false, roughness_estimate: 0.15 },
            craft_parameters: { groove_depth: 0.8, groove_width: 0.9, groove_shape: 'dovetail', wire_diameter: 0.8, wire_material: 'gold' },
            pass_status: true
        }),
        snapshot: ''
    },
    {
        name: '商·错金饕餮纹方鼎',
        groove_depth: 1.8, groove_width: 2.0, groove_shape: 'u',
        wire_diameter: 1.8, wire_material: 'gold',
        pattern_type: 'taotie', pattern_density: 3,
        firmness: 0.88, flatness: 0.76, stress: 0.15, friction: 0.75,
        quality_data: JSON.stringify({
            version: '1.0', era: '商代', artifact: '饕餮纹方鼎',
            evaluated_at: new Date().toISOString(),
            metrics: { firmness: 0.88, flatness: 0.76, stress: 0.15, friction: 0.75 },
            surface_quality: { wire_groove_ratio: 0.9, depth_ratio: 1.0, base_cracked: false, roughness_estimate: 0.24 },
            craft_parameters: { groove_depth: 1.8, groove_width: 2.0, groove_shape: 'u', wire_diameter: 1.8, wire_material: 'gold' },
            pass_status: true
        }),
        snapshot: ''
    },
    {
        name: '唐·银错金走龙纹盘',
        groove_depth: 0.6, groove_width: 0.7, groove_shape: 'v',
        wire_diameter: 0.55, wire_material: 'gold',
        pattern_type: 'dragon', pattern_density: 5,
        firmness: 0.58, flatness: 0.90, stress: 0.12, friction: 0.55,
        quality_data: JSON.stringify({
            version: '1.0', era: '唐代', artifact: '走龙纹盘',
            evaluated_at: new Date().toISOString(),
            metrics: { firmness: 0.58, flatness: 0.90, stress: 0.12, friction: 0.55 },
            surface_quality: { wire_groove_ratio: 0.786, depth_ratio: 1.09, base_cracked: false, roughness_estimate: 0.10 },
            craft_parameters: { groove_depth: 0.6, groove_width: 0.7, groove_shape: 'v', wire_diameter: 0.55, wire_material: 'gold' },
            pass_status: true
        }),
        snapshot: ''
    }
];

async function initDB() {
    const SQL = await initSqlJs();
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    if (fs.existsSync(DB_PATH)) {
        const buf = fs.readFileSync(DB_PATH);
        db = new SQL.Database(buf);
    } else {
        db = new SQL.Database();
    }

    db.run(`CREATE TABLE IF NOT EXISTS crafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        groove_depth REAL NOT NULL,
        groove_width REAL NOT NULL,
        groove_shape TEXT NOT NULL DEFAULT 'u',
        wire_diameter REAL NOT NULL,
        wire_material TEXT NOT NULL DEFAULT 'gold',
        pattern_type TEXT NOT NULL DEFAULT 'curve',
        pattern_density INTEGER NOT NULL DEFAULT 3,
        firmness REAL DEFAULT 0,
        flatness REAL DEFAULT 0,
        stress REAL DEFAULT 0,
        friction REAL DEFAULT 0,
        quality_data TEXT,
        snapshot TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS reference_crafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        era TEXT,
        artifact TEXT,
        groove_depth REAL NOT NULL,
        groove_width REAL NOT NULL,
        groove_shape TEXT NOT NULL,
        wire_diameter REAL NOT NULL,
        wire_material TEXT NOT NULL,
        description TEXT
    )`);

    const stmt = db.prepare('SELECT COUNT(*) as cnt FROM reference_crafts');
    stmt.step();
    const cnt = stmt.getAsObject().cnt;
    stmt.free();
    if (cnt === 0) {
        db.run('INSERT INTO reference_crafts (era, artifact, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['战国', '错金银云纹铜鼎', 1.2, 1.5, 'u', 1.2, 'gold', '典型战国时期错金工艺，槽深与丝径1:1匹配，U形槽工艺成熟']);
        db.run('INSERT INTO reference_crafts (era, artifact, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['西汉', '错金银鸟篆文壶', 1.0, 1.2, 'v', 1.0, 'silver', '汉代错银工艺代表，V形槽增强侧向摩擦力']);
        db.run('INSERT INTO reference_crafts (era, artifact, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['春秋', '错金嵌松石剑', 0.8, 0.9, 'dovetail', 0.8, 'gold', '燕尾槽机械锁定，兵器装饰的最高工艺水准']);
        db.run('INSERT INTO reference_crafts (era, artifact, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['商代', '错金饕餮纹方鼎', 1.8, 2.0, 'u', 1.8, 'gold', '大型礼器重器，深槽大丝，强度与视觉兼备']);
        db.run('INSERT INTO reference_crafts (era, artifact, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['唐代', '银错金走龙纹盘', 0.6, 0.7, 'v', 0.55, 'gold', '唐细金工工艺，浅槽细丝，平整度极高']);
    }

    saveDB();
}

function saveDB() {
    const data = db.export();
    const buf = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buf);
}

app.get('/api/crafts', (req, res) => {
    try {
        const results = [];
        const stmt = db.prepare('SELECT * FROM crafts ORDER BY created_at DESC');
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        res.json(results);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/crafts/:id', (req, res) => {
    try {
        const stmt = db.prepare('SELECT * FROM crafts WHERE id = ?');
        stmt.bind([parseInt(req.params.id)]);
        if (stmt.step()) {
            res.json(stmt.getAsObject());
        } else {
            res.status(404).json({ error: 'Not found' });
        }
        stmt.free();
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/crafts', (req, res) => {
    try {
        const { name, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, pattern_type, pattern_density, firmness, flatness, stress, friction, quality_data, snapshot } = req.body;
        db.run(
            'INSERT INTO crafts (name, groove_depth, groove_width, groove_shape, wire_diameter, wire_material, pattern_type, pattern_density, firmness, flatness, stress, friction, quality_data, snapshot) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name || '未命名工艺', groove_depth, groove_width, groove_shape || 'u', wire_diameter, wire_material || 'gold', pattern_type || 'curve', pattern_density || 3, firmness || 0, flatness || 0, stress || 0, friction || 0, quality_data || '', snapshot || '']
        );
        saveDB();
        const stmt = db.prepare('SELECT id FROM crafts ORDER BY id DESC LIMIT 1');
        stmt.step();
        const id = stmt.getAsObject().id;
        stmt.free();
        res.json({ id, message: '保存成功' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.delete('/api/crafts/:id', (req, res) => {
    try {
        db.run('DELETE FROM crafts WHERE id = ?', [parseInt(req.params.id)]);
        saveDB();
        res.json({ message: '删除成功' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/reference-crafts', (req, res) => {
    try {
        res.json(REFERENCE_CRAFTS);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/reference-db', (req, res) => {
    try {
        const results = [];
        const stmt = db.prepare('SELECT * FROM reference_crafts');
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        res.json(results);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/analyze', (req, res) => {
    try {
        const { groove_depth, groove_width, groove_shape, wire_diameter, wire_material } = req.body;
        const craft = new AncientMetalCraft({
            grooveDepth: groove_depth,
            grooveWidth: groove_width,
            grooveShape: groove_shape,
            wireDiameter: wire_diameter,
            wireMaterial: wire_material
        });
        const r = craft.evaluate();
        const ratio = wire_diameter / groove_width;
        const depthRatio = groove_depth / wire_diameter;

        let riskLevel = 'low';
        let suggestions = [];

        if (r.baseCracked) {
            riskLevel = 'critical';
            suggestions.push('丝径过大，青铜基体已开裂，工艺失败');
            suggestions.push('建议：减小丝径或增大槽宽');
        } else if (ratio > 1.3) {
            riskLevel = 'high';
            suggestions.push('丝槽比过高，接近基体开裂极限');
        } else if (depthRatio < 0.5) {
            riskLevel = 'medium';
            suggestions.push('槽深严重不足，嵌入力不够');
        }

        if (r.firmness < 0.3) suggestions.push('牢固度过低，金银丝易脱落');
        if (r.flatness < 0.4) suggestions.push('表面平整度不佳，影响外观质感');
        if (groove_shape !== 'dovetail' && r.firmness < 0.7) suggestions.push('建议改用燕尾槽提升机械锁定力');

        const optimal = {
            depth_ratio_target: 1.0,
            wire_groove_ratio_target: 0.9,
            recommended_groove_depth: wire_diameter * 1.05,
            recommended_groove_width: wire_diameter * 1.1,
            recommended_shape: 'dovetail'
        };

        const analysis = {
            input: { groove_depth, groove_width, groove_shape, wire_diameter, wire_material },
            evaluation: r,
            ratios: { depth_ratio: depthRatio, wire_groove_ratio: ratio },
            risk_level: riskLevel,
            suggestions,
            optimal_parameters: optimal,
            quality_score: Math.max(0, Math.round((r.firmness * 0.4 + r.flatness * 0.4 + (1 - r.stress) * 0.2) * 100))
        };

        res.json(analysis);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initDB().then(() => {
    app.listen(PORT, () => {
        console.log(`金银错工艺模拟器已启动: http://localhost:${PORT}`);
        console.log(`- 古代工艺库: /api/reference-crafts`);
        console.log(`- 工艺分析API: POST /api/analyze`);
    });
}).catch(err => {
    console.error('数据库初始化失败:', err);
    process.exit(1);
});
