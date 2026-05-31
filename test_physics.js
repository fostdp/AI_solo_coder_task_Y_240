const assert = require('assert');
const http = require('http');
const AncientMetalCraft = require('./public/craft-framework.js');

function evaluateCraft(grooveDepth, grooveWidth, grooveShape, wireDiameter, wireMaterial) {
    return new AncientMetalCraft({ grooveDepth, grooveWidth, grooveShape, wireDiameter, wireMaterial }).evaluate();
}

function httpPost(url, body) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const u = new URL(url);
        const req = http.request({
            hostname: u.hostname, port: u.port, path: u.pathname,
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
        }, res => {
            let buf = '';
            res.on('data', c => buf += c);
            res.on('end', () => { try { resolve(JSON.parse(buf)); } catch(e) { reject(e); } });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

function httpGet(url) {
    return new Promise((resolve, reject) => {
        const u = new URL(url);
        http.get({ hostname: u.hostname, port: u.port, path: u.pathname }, res => {
            let buf = '';
            res.on('data', c => buf += c);
            res.on('end', () => { try { resolve(JSON.parse(buf)); } catch(e) { reject(e); } });
        }).on('error', reject);
    });
}

const passed = [];
const failed = [];

function test(id, description, fn) {
    try {
        fn();
        passed.push({ id, description });
        console.log(`  ✓ #${id} ${description}`);
    } catch (e) {
        failed.push({ id, description, error: e.message, expected: e.expected, actual: e.actual, operator: e.operator });
        console.log(`  ✗ #${id} ${description}`);
        console.log(`    断言失败: ${e.message}`);
        if (e.expected !== undefined) console.log(`    期望: ${e.expected}`);
        if (e.actual !== undefined) console.log(`    实际: ${e.actual}`);
    }
}

(async function runAll() {
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║  金银错工艺模拟器 — 测试验证报告                              ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');

    // ================================================================
    //  测试集1: 槽深从0.5mm减至0.1mm时牢固度应单调下降
    // ================================================================
    console.log('━━━ 测试集1: 槽深减小 → 牢固度下降 ━━━');
    console.log('  固定参数: 槽宽=1.5mm, U形槽, 丝径=1.2mm, 金丝\n');

    const depths = [0.5, 0.4, 0.3, 0.2, 0.1];
    const results1 = depths.map(d => {
        const r = evaluateCraft(d, 1.5, 'u', 1.2, 'gold');
        console.log(`  槽深=${d}mm → 深径比=${r.depthRatio.toFixed(3)}, 牢固度=${(r.firmness*100).toFixed(2)}%`);
        return { depth: d, ...r };
    });

    test('1.1', '槽深0.5mm时牢固度 > 0 (有嵌入力)', () => {
        assert.ok(results1[0].firmness > 0, `牢固度应为正值, 实际=${results1[0].firmness}`);
    });

    test('1.2', '槽深0.5mm → 0.4mm: 牢固度下降', () => {
        assert.ok(results1[0].firmness > results1[1].firmness,
            `0.5mm(${(results1[0].firmness*100).toFixed(2)}%) 应 > 0.4mm(${(results1[1].firmness*100).toFixed(2)}%)`);
    });

    test('1.3', '槽深0.4mm → 0.3mm: 牢固度下降', () => {
        assert.ok(results1[1].firmness > results1[2].firmness,
            `0.4mm(${(results1[1].firmness*100).toFixed(2)}%) 应 > 0.3mm(${(results1[2].firmness*100).toFixed(2)}%)`);
    });

    test('1.4', '槽深0.3mm → 0.2mm: 牢固度下降', () => {
        assert.ok(results1[2].firmness > results1[3].firmness,
            `0.3mm(${(results1[2].firmness*100).toFixed(2)}%) 应 > 0.2mm(${(results1[3].firmness*100).toFixed(2)}%)`);
    });

    test('1.5', '槽深0.2mm → 0.1mm: 牢固度下降', () => {
        assert.ok(results1[3].firmness > results1[4].firmness,
            `0.2mm(${(results1[3].firmness*100).toFixed(2)}%) 应 > 0.1mm(${(results1[4].firmness*100).toFixed(2)}%)`);
    });

    test('1.6', '槽深0.1mm时牢固度应 < 15% (极浅槽几乎无法固定)', () => {
        assert.ok(results1[4].firmness < 0.15,
            `0.1mm牢固度=${(results1[4].firmness*100).toFixed(2)}% 应 < 15%`);
    });

    test('1.7', '槽深0.1mm时牢固度应 < 槽深0.5mm时牢固度的一半', () => {
        assert.ok(results1[4].firmness < results1[0].firmness * 0.5,
            `0.1mm(${(results1[4].firmness*100).toFixed(2)}%) 应 < 0.5mm的一半(${(results1[0].firmness*50).toFixed(2)}%)`);
    });

    // 跨槽形验证
    console.log('\n  跨槽形验证 (槽深0.3mm, 槽宽1.5mm, 丝径1.2mm):');
    const shapes = ['v', 'u', 'dovetail'];
    const shapeNames = { v: 'V形', u: 'U形', dovetail: '燕尾形' };
    for (const s of shapes) {
        const r = evaluateCraft(0.3, 1.5, s, 1.2, 'gold');
        test(`1.8-${s}`, `${shapeNames[s]}槽浅槽(0.3mm)时牢固度 < 深槽(2.0mm)`, () => {
            const deep = evaluateCraft(2.0, 1.5, s, 1.2, 'gold');
            assert.ok(r.firmness < deep.firmness,
                `${shapeNames[s]}浅槽(${(r.firmness*100).toFixed(2)}%) 应 < 深槽(${(deep.firmness*100).toFixed(2)}%)`);
        });
    }

    // ================================================================
    //  测试集2: 金银丝直径超过槽宽时触发基体开裂
    // ================================================================
    console.log('\n━━━ 测试集2: 丝径超槽宽 → 基体开裂 ━━━');
    console.log('  固定参数: 槽深=2.0mm, 槽宽=1.5mm, U形槽, 金丝\n');

    const wireTests = [
        { wire: 1.0, desc: '丝径=1.0mm, 丝槽比=0.67, 正常' },
        { wire: 1.2, desc: '丝径=1.2mm, 丝槽比=0.80, 正常' },
        { wire: 1.5, desc: '丝径=1.5mm, 丝槽比=1.00, 紧配合' },
        { wire: 2.0, desc: '丝径=2.0mm, 丝槽比=1.33, 过盈' },
        { wire: 2.2, desc: '丝径=2.2mm, 丝槽比=1.47, 严重过盈' },
        { wire: 2.5, desc: '丝径=2.5mm, 丝槽比=1.67, 极度过盈' },
    ];

    const results2 = wireTests.map(t => {
        const r = evaluateCraft(2.0, 1.5, 'u', t.wire, 'gold');
        console.log(`  ${t.desc} → 应力=${(r.stress*100).toFixed(1)}%, 开裂=${r.baseCracked}`);
        return { ...t, ...r };
    });

    test('2.1', '丝槽比<1.0时基体不开裂', () => {
        assert.strictEqual(results2[0].baseCracked, false, '丝径1.0mm(丝槽比0.67)不应开裂');
    });

    test('2.2', '丝槽比=1.0时基体不开裂', () => {
        assert.strictEqual(results2[2].baseCracked, false, '丝径1.5mm(丝槽比1.00)不应开裂');
    });

    test('2.3', '丝槽比>1.4时基体开裂', () => {
        assert.strictEqual(results2[4].baseCracked, true, '丝径2.2mm(丝槽比1.47)应触发开裂');
    });

    test('2.4', '丝槽比>1.6时基体开裂', () => {
        assert.strictEqual(results2[5].baseCracked, true, '丝径2.5mm(丝槽比1.67)应触发开裂');
    });

    test('2.5', '丝槽比>1.4时应力>70%', () => {
        assert.ok(results2[4].stress > 0.7,
            `丝径2.2mm应力=${(results2[4].stress*100).toFixed(1)}% 应>70%`);
    });

    test('2.6', '丝槽比>1.6时应力=100%', () => {
        assert.strictEqual(results2[5].stress, 1.0, '丝径2.5mm应力应为100%');
    });

    test('2.7', '开裂后牢固度应低于正常嵌入', () => {
        const normalFirm = results2[1].firmness;
        const crackedFirm = results2[4].firmness;
        assert.ok(crackedFirm < normalFirm,
            `开裂后(${(crackedFirm*100).toFixed(2)}%) 应 < 正常(${(normalFirm*100).toFixed(2)}%)`);
    });

    test('2.8', '丝槽比=1.33(过盈)时不开裂但应力升高', () => {
        assert.strictEqual(results2[3].baseCracked, false, '丝径2.0mm(丝槽比1.33)不应开裂');
        assert.ok(results2[3].stress > results2[1].stress,
            `丝径2.0mm应力(${(results2[3].stress*100).toFixed(1)}%) 应 > 1.2mm(${(results2[1].stress*100).toFixed(1)}%)`);
    });

    // 跨材质验证
    console.log('\n  跨材质验证 (槽深2.0mm, 槽宽1.5mm, 丝径2.5mm):');
    test('2.9', '银丝过粗同样触发开裂', () => {
        const r = evaluateCraft(2.0, 1.5, 'u', 2.5, 'silver');
        assert.strictEqual(r.baseCracked, true, '银丝丝槽比1.67应触发开裂');
    });

    test('2.10', '金丝过粗同样触发开裂', () => {
        const r = evaluateCraft(2.0, 1.5, 'u', 2.5, 'gold');
        assert.strictEqual(r.baseCracked, true, '金丝丝槽比1.67应触发开裂');
    });

    // ================================================================
    //  测试集3: 后端成品数据包含平整度数值
    // ================================================================
    console.log('\n━━━ 测试集3: 后端成品数据 → 平整度字段 ━━━\n');

    const API = 'http://localhost:3000';

    let savedId = null;
    let saveResp = null;

    try {
        const qualityData = JSON.stringify({
            version: '1.0',
            evaluated_at: new Date().toISOString(),
            metrics: { firmness: 0.828, flatness: 0.462, stress: 0.04, friction: 0.62 },
            surface_quality: { wire_groove_ratio: 0.8, depth_ratio: 1.667, base_cracked: false, roughness_estimate: 0.538 },
            craft_parameters: { groove_depth: 2.0, groove_width: 1.5, groove_shape: 'u', wire_diameter: 1.2, wire_material: 'gold' },
            pass_status: true
        });

        saveResp = await httpPost(`${API}/api/crafts`, {
            name: '测试-平整度验证',
            groove_depth: 2.0,
            groove_width: 1.5,
            groove_shape: 'u',
            wire_diameter: 1.2,
            wire_material: 'gold',
            pattern_type: 'curve',
            pattern_density: 3,
            firmness: 0.828,
            flatness: 0.462,
            stress: 0.04,
            friction: 0.62,
            quality_data: qualityData,
            snapshot: ''
        });

        test('3.1', 'POST /api/crafts 返回成功', () => {
            assert.ok(saveResp && saveResp.id !== undefined, `应返回id, 实际=${JSON.stringify(saveResp)}`);
        });

        savedId = saveResp.id;

        const list = await httpGet(`${API}/api/crafts`);
        const found = list.find(c => c.name === '测试-平整度验证');

        test('3.2', 'GET /api/crafts 列表包含刚保存的记录', () => {
            assert.ok(found !== undefined, '列表中应能找到刚保存的记录');
        });

        test('3.3', '返回数据包含 flatness 字段', () => {
            assert.ok(found && found.flatness !== undefined, `应有flatness字段, 实际字段=${found ? Object.keys(found).join(',') : '无'}`);
        });

        test('3.4', 'flatness 值与保存时一致 (0.462)', () => {
            assert.ok(found && Math.abs(found.flatness - 0.462) < 0.01,
                `flatness=${found ? found.flatness : '无'}, 期望≈0.462`);
        });

        test('3.5', '返回数据包含 stress 字段', () => {
            assert.ok(found && found.stress !== undefined, `应有stress字段`);
        });

        test('3.6', '返回数据包含 friction 字段', () => {
            assert.ok(found && found.friction !== undefined, `应有friction字段`);
        });

        test('3.7', '返回数据包含 quality_data 字段', () => {
            assert.ok(found && found.quality_data !== undefined && found.quality_data !== '', `应有quality_data字段且非空`);
        });

        test('3.8', 'quality_data 可解析为 JSON', () => {
            let parsed = null;
            try { parsed = JSON.parse(found.quality_data); } catch(e) {}
            assert.ok(parsed !== null, `quality_data应为合法JSON`);
        });

        test('3.9', 'quality_data.metrics 包含 flatness 数值', () => {
            const parsed = JSON.parse(found.quality_data);
            assert.ok(parsed.metrics && parsed.metrics.flatness !== undefined,
                `metrics.flatness 应存在, 实际=${JSON.stringify(parsed.metrics || {})}`);
        });

        test('3.10', 'quality_data.surface_quality 包含 roughness_estimate', () => {
            const parsed = JSON.parse(found.quality_data);
            assert.ok(parsed.surface_quality && parsed.surface_quality.roughness_estimate !== undefined,
                `surface_quality.roughness_estimate 应存在`);
        });

        test('3.11', 'quality_data.surface_quality 包含 base_cracked', () => {
            const parsed = JSON.parse(found.quality_data);
            assert.ok(parsed.surface_quality && parsed.surface_quality.base_cracked !== undefined,
                `surface_quality.base_cracked 应存在`);
        });

        test('3.12', 'quality_data 包含 pass_status 布尔判定', () => {
            const parsed = JSON.parse(found.quality_data);
            assert.ok(parsed.pass_status !== undefined && typeof parsed.pass_status === 'boolean',
                `pass_status 应为布尔值, 实际=${typeof parsed.pass_status}`);
        });

        // 单条记录查询
        if (savedId !== undefined) {
            const single = await httpGet(`${API}/api/crafts/${savedId}`);
            test('3.13', 'GET /api/crafts/:id 返回 flatness 字段', () => {
                assert.ok(single.flatness !== undefined,
                    `单条查询应包含flatness, 实际字段=${Object.keys(single).join(',')}`);
            });

            test('3.14', '单条查询 flatness 值正确', () => {
                assert.ok(Math.abs(single.flatness - 0.462) < 0.01,
                    `flatness=${single.flatness}, 期望≈0.462`);
            });
        }

    } catch (e) {
        test('3.0', '后端API连接', () => {
            assert.fail(`API请求失败: ${e.message}`);
        });
    }

    // ================================================================
    //  汇总
    // ================================================================
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║  测试结果汇总                                                ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');
    console.log(`  通过: ${passed.length}  失败: ${failed.length}  总计: ${passed.length + failed.length}\n`);

    if (failed.length > 0) {
        console.log('  ┌─────────────────────────────────────────────────────────┐');
        console.log('  │  失败用例明细                                             │');
        console.log('  └─────────────────────────────────────────────────────────┘\n');
        for (const f of failed) {
            console.log(`  ✗ #${f.id} ${f.description}`);
            console.log(`    原因: ${f.error}`);
            if (f.expected !== undefined) console.log(`    期望值: ${JSON.stringify(f.expected)}`);
            if (f.actual !== undefined) console.log(`    实际值: ${JSON.stringify(f.actual)}`);
            console.log('');
        }
    } else {
        console.log('  🎉 全部通过，无失败用例。\n');
    }

    process.exit(failed.length > 0 ? 1 : 0);
})();
