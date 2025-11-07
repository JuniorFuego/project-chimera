#!/usr/bin/env node

/**
 * Simple validation script for ChimeraID contract
 * Checks for basic syntax issues and common patterns
 */

const fs = require('fs');
const path = require('path');

function validateRustFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const errors = [];
    const warnings = [];

    // Check for basic syntax issues
    const lines = content.split('\n');
    let braceCount = 0;
    let parenCount = 0;
    let bracketCount = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNum = i + 1;

        // Count braces, parens, brackets
        for (const char of line) {
            switch (char) {
                case '{': braceCount++; break;
                case '}': braceCount--; break;
                case '(': parenCount++; break;
                case ')': parenCount--; break;
                case '[': bracketCount++; break;
                case ']': bracketCount--; break;
            }
        }

        // Check for common issues
        if (line.includes('use ') && !line.includes(';') && !line.includes('{')) {
            warnings.push(`Line ${lineNum}: Use statement might be missing semicolon`);
        }

        if (line.includes('fn ') && line.includes('->') && !line.includes('{') && !line.includes(';')) {
            warnings.push(`Line ${lineNum}: Function declaration might be incomplete`);
        }
    }

    // Check final counts
    if (braceCount !== 0) {
        errors.push(`Mismatched braces: ${braceCount > 0 ? 'missing' : 'extra'} ${Math.abs(braceCount)} closing brace(s)`);
    }
    if (parenCount !== 0) {
        errors.push(`Mismatched parentheses: ${parenCount > 0 ? 'missing' : 'extra'} ${Math.abs(parenCount)} closing paren(s)`);
    }
    if (bracketCount !== 0) {
        errors.push(`Mismatched brackets: ${bracketCount > 0 ? 'missing' : 'extra'} ${Math.abs(bracketCount)} closing bracket(s)`);
    }

    return { errors, warnings };
}

function main() {
    const contractDir = path.join(__dirname, 'chimera-id', 'src');
    const files = ['lib.rs', 'contract.rs', 'msg.rs', 'state.rs', 'error.rs'];

    console.log('🔍 Validating ChimeraID contract files...\n');

    let totalErrors = 0;
    let totalWarnings = 0;

    for (const file of files) {
        const filePath = path.join(contractDir, file);
        
        if (!fs.existsSync(filePath)) {
            console.log(`❌ ${file}: File not found`);
            totalErrors++;
            continue;
        }

        const { errors, warnings } = validateRustFile(filePath);
        
        if (errors.length === 0 && warnings.length === 0) {
            console.log(`✅ ${file}: OK`);
        } else {
            console.log(`📁 ${file}:`);
            
            if (errors.length > 0) {
                console.log('  ❌ Errors:');
                errors.forEach(error => console.log(`    - ${error}`));
                totalErrors += errors.length;
            }
            
            if (warnings.length > 0) {
                console.log('  ⚠️  Warnings:');
                warnings.forEach(warning => console.log(`    - ${warning}`));
                totalWarnings += warnings.length;
            }
        }
        console.log();
    }

    console.log(`📊 Summary: ${totalErrors} errors, ${totalWarnings} warnings`);
    
    if (totalErrors === 0) {
        console.log('🎉 Basic syntax validation passed!');
        
        // Check for key implementation features
        console.log('\n🔍 Checking implementation features...');
        
        const contractFile = path.join(contractDir, 'contract.rs');
        const contractContent = fs.readFileSync(contractFile, 'utf8');
        
        const features = [
            { name: 'SBT functionality', pattern: /passport_id.*CHIMERA_/ },
            { name: 'AddStamp message', pattern: /ExecuteMsg::AddStamp/ },
            { name: 'Whitelist validation', pattern: /validate_caller_whitelisted/ },
            { name: 'GetPassport query', pattern: /QueryMsg::GetPassport/ },
            { name: 'GetStamps query', pattern: /QueryMsg::GetStamps/ },
            { name: 'Timestamp validation', pattern: /validate_stamp_data/ },
            { name: 'Duplicate prevention', pattern: /STAMP_DEDUPLICATION/ },
            { name: 'Unit tests', pattern: /#\[test\]/ }
        ];
        
        features.forEach(feature => {
            if (feature.pattern.test(contractContent)) {
                console.log(`  ✅ ${feature.name}: Implemented`);
            } else {
                console.log(`  ❌ ${feature.name}: Missing`);
            }
        });
        
        return 0;
    } else {
        console.log('❌ Validation failed with errors');
        return 1;
    }
}

if (require.main === module) {
    process.exit(main());
}