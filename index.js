// index.js
const fs = require('fs');

function gcdBigInt(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) {
        const t = a % b;
        a = b;
        b = t;
    }
    return a;
}

class Fraction {
    constructor(num, den = 1n) {
        if (den === 0n) throw new Error('Denominator zero');
        if (den < 0n) { num = -num; den = -den; }
        const g = gcdBigInt(num, den);
        this.num = num / g;
        this.den = den / g;
    }

    static zero() { return new Fraction(0n, 1n); }
    static fromBigInt(b) { return new Fraction(BigInt(b), 1n); }

    add(other) {
        const n = this.num * other.den + other.num * this.den;
        const d = this.den * other.den;
        return new Fraction(n, d);
    }
    mul(other) {
        return new Fraction(this.num * other.num, this.den * other.den);
    }
    div(other) {
        if (other.num === 0n) throw new Error('Divide by zero');
        return new Fraction(this.num * other.den, this.den * other.num);
    }

    toIntegerIfExact() {
        if (this.den === 1n) return this.num;
        if (this.num % this.den === 0n) return this.num / this.den;
        return null;
    }

    toString() {
        if (this.den === 1n) return this.num.toString();
        return `${this.num.toString()}/${this.den.toString()}`;
    }
}

function charToDigit(ch) {
    if ('0' <= ch && ch <= '9') return ch.charCodeAt(0) - 48;
    ch = ch.toLowerCase();
    if ('a' <= ch && ch <= 'z') return ch.charCodeAt(0) - 97 + 10;
    throw new Error('Invalid digit char: ' + ch);
}

function parseBigIntFromBase(str, base) {
    const b = BigInt(Number(base));
    let val = 0n;
    for (let ch of str.trim()) {
        if (ch === '_') continue;
        const d = BigInt(charToDigit(ch));
        if (d >= b) throw new Error(`Digit ${ch} >= base ${base}`);
        val = val * b + d;
    }
    return val;
}

function lagrangeAtZero(pointsSubset) {
    let sum = Fraction.zero();
    for (let i = 0; i < pointsSubset.length; i++) {
        const xi = pointsSubset[i].x;
        const yi = Fraction.fromBigInt(pointsSubset[i].y);

        let li = Fraction.fromBigInt(1n);
        for (let j = 0; j < pointsSubset.length; j++) {
            if (j === i) continue;
            const xj = pointsSubset[j].x;
            const numer = new Fraction(-xj, 1n);
            const denom = new Fraction(xi - xj, 1n);
            li = li.mul(numer.div(denom));
        }
        sum = sum.add(yi.mul(li));
    }
    return sum;
}

function combinations(arr, k) {
    const out = [];
    const n = arr.length;
    function backtrack(start, chosen) {
        if (chosen.length === k) {
            out.push(chosen.slice());
            return;
        }
        for (let i = start; i <= n - (k - chosen.length); i++) {
            chosen.push(arr[i]);
            backtrack(i + 1, chosen);
            chosen.pop();
        }
    }
    backtrack(0, []);
    return out;
}

function findSecretFromJSON(testcase) {
    const { n, k } = testcase.keys;
    let points = [];
    for (const key of Object.keys(testcase)) {
        if (key === 'keys') continue;
        if (!/^\d+$/.test(key)) continue;
        const xNum = Number(key);
        const base = testcase[key].base;
        const valueStr = testcase[key].value;
        const yBig = parseBigIntFromBase(valueStr, base);
        points.push({ x: BigInt(xNum), y: yBig });
    }

    points.sort((a, b) => (a.x < b.x ? -1 : a.x > b.x ? 1 : 0));

    if (points.length < k) throw new Error('Not enough shares in input');

    const idx = points.map((_, i) => i);
    const comb = combinations(idx, k);

    const tally = new Map();
    const subsetThatGave = new Map();

    for (const c of comb) {
        const subsetPoints = c.map(i => points[i]);
        const secretFrac = lagrangeAtZero(subsetPoints);
        const key = `${secretFrac.num.toString()}/${secretFrac.den.toString()}`;
        tally.set(key, (tally.get(key) || 0) + 1);
        if (!subsetThatGave.has(key)) subsetThatGave.set(key, subsetPoints);
    }

    let bestKey = null;
    let bestCount = -1;
    for (const [kstr, v] of tally.entries()) {
        if (v > bestCount) {
            bestCount = v;
            bestKey = kstr;
        }
    }

    if (!bestKey) throw new Error('Could not determine modal secret');

    const [numStr, denStr] = bestKey.split('/');
    const secretFrac = new Fraction(BigInt(numStr), BigInt(denStr));
    const intValue = secretFrac.toIntegerIfExact();
    if (intValue === null) {
        return { secretFraction: secretFrac, subset: subsetThatGave.get(bestKey) };
    }
    return { secret: intValue, subset: subsetThatGave.get(bestKey) };
}

if (require.main === module) {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        console.error('Usage: node index.js <input.json>');
        process.exit(1);
    }
    const filename = args[0];
    const raw = fs.readFileSync(filename, 'utf8');
    const testcase = JSON.parse(raw);

    try {
        const res = findSecretFromJSON(testcase);
        if (res.secret !== undefined) {
            console.log('Secret:', res.secret.toString());
        } else {
            console.log('Secret (rational):', res.secretFraction.toString());
        }
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}
