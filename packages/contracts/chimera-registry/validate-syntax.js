const fs = require('fs');
const path = require('path');

// Simple syntax validation for Rust files
function validateRustSyntax(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Basic syntax checks
        const openBraces = (content.match(/\{/g) || []).length;
        const closeBraces = (content.match(/\}/g) || []).length;
        const openParens = (content.match(/\(/g) || []).length;
        const closeParens = (content.match(/\)/g) || []).length;
        
        console.log(`\n=== ${path.basename(filePath)} ===`);
        console.log(`Braces: ${openBraces} open, ${closeBraces} close`);
        console.log(`Parentheses: ${openParens} open, ${closeParens} close`);
        
        if (openBraces !== closeBraces) {
            console.log(`❌ Mismatched braces in ${filePath}`);
            return false;
        }
        
        if (openParens !== closeParens) {
            console.log(`❌ Mismatched parentheses in ${filePath}`);
            return false;
        }
        
        // Check for common syntax issues
        const lines = content.split('\n');
        let hasIssues = false;
        
        lines.forEach((line, index) => {
            // Check for unterminated strings
            const singleQuotes = (line.match(/'/g) || []).length;
            const doubleQuotes = (line.match(/"/g) || []).length;
            
            if (singleQuotes % 2 !== 0 || doubleQuotes % 2 !== 0) {
                console.log(`❌ Potential unterminated string at line ${index + 1}: ${line.trim()}`);
                hasIssues = true;
            }
        });
        
        if (!hasIssues) {
            console.log(`✅ Basic syntax looks good`);
        }
        
        return !hasIssues;
        
    } catch (error) {
        console.log(`❌ Error reading ${filePath}: ${error.message}`);
        return false;
    }
}

// Validate all Rust files in the chimera-registry src directory
const srcDir = path.join(__dirname, 'src');
const rustFiles = fs.readdirSync(srcDir).filter(file => file.endsWith('.rs'));

console.log('🔍 Validating ChimeraRegistry contract syntax...');

let allValid = true;
rustFiles.forEach(file => {
    const filePath = path.join(srcDir, file);
    const isValid = validateRustSyntax(filePath);
    allValid = allValid && isValid;
});

console.log(`\n${allValid ? '✅' : '❌'} Overall validation: ${allValid ? 'PASSED' : 'FAILED'}`);

// Check if all required functions are implemented
const contractContent = fs.readFileSync(path.join(srcDir, 'contract.rs'), 'utf8');

const requiredFunctions = [
    'execute_register_game',
    'execute_register_asset_schema', 
    'execute_update_game_status',
    'query_is_game_whitelisted',
    'query_get_game',
    'query_get_asset_schema',
    'query_list_games'
];

console.log('\n🔍 Checking required functions...');
requiredFunctions.forEach(func => {
    if (contractContent.includes(func)) {
        console.log(`✅ ${func} - implemented`);
    } else {
        console.log(`❌ ${func} - missing`);
        allValid = false;
    }
});

console.log(`\n${allValid ? '🎉' : '💥'} ChimeraRegistry implementation ${allValid ? 'complete' : 'incomplete'}!`);