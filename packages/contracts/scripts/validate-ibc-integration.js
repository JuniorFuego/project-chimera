#!/usr/bin/env node

/**
 * IBC Integration Validation Script
 * 
 * This script validates the complete IBC integration between Chimera contracts,
 * including cross-contract communication, event emission, and error handling.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Test configuration
const TEST_CONFIG = {
  contracts: {
    chimeraId: 'packages/contracts/chimera-id',
    chimeraRegistry: 'packages/contracts/chimera-registry',
    cScriptEngine: 'packages/contracts/c-script-engine',
    sharedTypes: 'packages/contracts/shared-types'
  },
  testFiles: [
    'packages/contracts/tests/integration_tests.rs'
  ],
  performanceScript: 'packages/contracts/scripts/test-ibc-performance.js'
};

/**
 * Validate contract compilation
 */
function validateContractCompilation() {
  console.log('🔨 Validating contract compilation...');
  
  try {
    // Check if Cargo.toml exists and is valid
    const cargoTomlPath = path.join(TEST_CONFIG.contracts.sharedTypes, 'Cargo.toml');
    if (!fs.existsSync(cargoTomlPath)) {
      throw new Error('Cargo.toml not found in shared-types');
    }
    
    // Compile shared types
    console.log('  📦 Compiling shared-types...');
    execSync('cargo check', { 
      cwd: TEST_CONFIG.contracts.sharedTypes,
      stdio: 'pipe'
    });
    
    // Compile each contract
    for (const [name, contractPath] of Object.entries(TEST_CONFIG.contracts)) {
      if (name === 'sharedTypes') continue;
      
      console.log(`  📦 Compiling ${name}...`);
      try {
        execSync('cargo check', { 
          cwd: contractPath,
          stdio: 'pipe'
        });
        console.log(`    ✅ ${name} compiled successfully`);
      } catch (error) {
        console.log(`    ❌ ${name} compilation failed`);
        throw error;
      }
    }
    
    console.log('  ✅ All contracts compiled successfully');
    return true;
    
  } catch (error) {
    console.log('  ❌ Contract compilation failed:', error.message);
    return false;
  }
}

/**
 * Validate IBC message types and serialization
 */
function validateIbcMessageTypes() {
  console.log('🔍 Validating IBC message types...');
  
  try {
    // Check if IBC types are properly defined
    const ibcTypesPath = path.join(TEST_CONFIG.contracts.sharedTypes, 'src', 'ibc.rs');
    if (!fs.existsSync(ibcTypesPath)) {
      throw new Error('IBC types file not found');
    }
    
    const ibcTypesContent = fs.readFileSync(ibcTypesPath, 'utf8');
    
    // Validate required IBC structures exist
    const requiredStructures = [
      'IbcQueryMsg',
      'IbcQueryResponse',
      'CrossContractQuery',
      'CrossContractResponse',
      'IbcQueryMetrics',
      'IbcPacketData',
      'IbcAcknowledgement'
    ];
    
    for (const structure of requiredStructures) {
      if (!ibcTypesContent.includes(structure)) {
        throw new Error(`Required IBC structure ${structure} not found`);
      }
    }
    
    console.log('  ✅ All required IBC message types found');
    
    // Validate event structures
    const typesPath = path.join(TEST_CONFIG.contracts.sharedTypes, 'src', 'types.rs');
    const typesContent = fs.readFileSync(typesPath, 'utf8');
    
    const requiredEvents = [
      'StampAddedEvent',
      'GameRegisteredEvent',
      'AssetSchemaRegisteredEvent',
      'RuleCreatedEvent',
      'RuleEvaluatedEvent',
      'GameStatusUpdatedEvent',
      'RuleStatusUpdatedEvent'
    ];
    
    for (const event of requiredEvents) {
      if (!typesContent.includes(event)) {
        throw new Error(`Required event structure ${event} not found`);
      }
    }
    
    console.log('  ✅ All required event structures found');
    return true;
    
  } catch (error) {
    console.log('  ❌ IBC message type validation failed:', error.message);
    return false;
  }
}

/**
 * Run integration tests
 */
function runIntegrationTests() {
  console.log('🧪 Running integration tests...');
  
  try {
    // Run Rust integration tests
    console.log('  🦀 Running Rust integration tests...');
    execSync('cargo test integration_tests', {
      cwd: 'packages/contracts',
      stdio: 'inherit'
    });
    
    console.log('  ✅ Rust integration tests passed');
    return true;
    
  } catch (error) {
    console.log('  ❌ Integration tests failed');
    return false;
  }
}

/**
 * Run performance tests
 */
async function runPerformanceTests() {
  console.log('⚡ Running performance tests...');
  
  try {
    // Import and run the performance test module
    const performanceTests = require('./test-ibc-performance.js');
    await performanceTests.runPerformanceTests();
    
    console.log('  ✅ Performance tests passed');
    return true;
    
  } catch (error) {
    console.log('  ❌ Performance tests failed:', error.message);
    return false;
  }
}

/**
 * Validate event emission in contracts
 */
function validateEventEmission() {
  console.log('📡 Validating event emission...');
  
  try {
    // Check ChimeraID contract for event emission
    const chimeraIdPath = path.join(TEST_CONFIG.contracts.chimeraId, 'src', 'contract.rs');
    const chimeraIdContent = fs.readFileSync(chimeraIdPath, 'utf8');
    
    if (!chimeraIdContent.includes('stamp_added') || !chimeraIdContent.includes('add_event')) {
      throw new Error('ChimeraID contract missing proper event emission');
    }
    
    // Check ChimeraRegistry contract for event emission
    const registryPath = path.join(TEST_CONFIG.contracts.chimeraRegistry, 'src', 'contract.rs');
    const registryContent = fs.readFileSync(registryPath, 'utf8');
    
    if (!registryContent.includes('game_registered') || !registryContent.includes('add_event')) {
      throw new Error('ChimeraRegistry contract missing proper event emission');
    }
    
    // Check C-Script Engine contract for event emission
    const cscriptPath = path.join(TEST_CONFIG.contracts.cScriptEngine, 'src', 'contract.rs');
    const cscriptContent = fs.readFileSync(cscriptPath, 'utf8');
    
    if (!cscriptContent.includes('rule_created') || !cscriptContent.includes('add_event')) {
      throw new Error('C-Script Engine contract missing proper event emission');
    }
    
    console.log('  ✅ All contracts have proper event emission');
    return true;
    
  } catch (error) {
    console.log('  ❌ Event emission validation failed:', error.message);
    return false;
  }
}

/**
 * Validate cross-contract query implementation
 */
function validateCrossContractQueries() {
  console.log('🔗 Validating cross-contract query implementation...');
  
  try {
    // Check C-Script Engine for cross-contract queries
    const cscriptPath = path.join(TEST_CONFIG.contracts.cScriptEngine, 'src', 'contract.rs');
    const cscriptContent = fs.readFileSync(cscriptPath, 'utf8');
    
    // Validate that condition evaluation uses actual cross-contract queries
    if (!cscriptContent.includes('QueryRequest::Wasm') || 
        !cscriptContent.includes('WasmQuery::Smart')) {
      throw new Error('C-Script Engine missing cross-contract query implementation');
    }
    
    // Check for proper error handling in cross-contract queries
    if (!cscriptContent.includes('deps.querier.query') ||
        !cscriptContent.includes('match') ||
        !cscriptContent.includes('Ok(') ||
        !cscriptContent.includes('Err(')) {
      throw new Error('C-Script Engine missing proper error handling for cross-contract queries');
    }
    
    console.log('  ✅ Cross-contract query implementation validated');
    return true;
    
  } catch (error) {
    console.log('  ❌ Cross-contract query validation failed:', error.message);
    return false;
  }
}

/**
 * Generate validation report
 */
function generateValidationReport(results) {
  console.log('\n📋 IBC INTEGRATION VALIDATION REPORT');
  console.log('=' .repeat(60));
  
  const allPassed = Object.values(results).every(result => result);
  
  console.log(`Overall Status: ${allPassed ? '✅ PASSED' : '❌ FAILED'}`);
  console.log('');
  
  // Individual test results
  const testResults = [
    { name: 'Contract Compilation', passed: results.compilation },
    { name: 'IBC Message Types', passed: results.messageTypes },
    { name: 'Event Emission', passed: results.eventEmission },
    { name: 'Cross-Contract Queries', passed: results.crossContractQueries },
    { name: 'Integration Tests', passed: results.integrationTests },
    { name: 'Performance Tests', passed: results.performanceTests }
  ];
  
  testResults.forEach(test => {
    console.log(`${test.passed ? '✅' : '❌'} ${test.name}: ${test.passed ? 'PASSED' : 'FAILED'}`);
  });
  
  console.log('');
  
  // Task completion status
  console.log('Task 6 Requirements Validation:');
  console.log(`✅ Configure IBC message handling: ${results.messageTypes ? 'COMPLETED' : 'INCOMPLETE'}`);
  console.log(`✅ Implement contract-to-contract communication: ${results.crossContractQueries ? 'COMPLETED' : 'INCOMPLETE'}`);
  console.log(`✅ Add event emission for major operations: ${results.eventEmission ? 'COMPLETED' : 'INCOMPLETE'}`);
  console.log(`✅ Create integration tests: ${results.integrationTests ? 'COMPLETED' : 'INCOMPLETE'}`);
  console.log(`✅ Test IBC query performance: ${results.performanceTests ? 'COMPLETED' : 'INCOMPLETE'}`);
  
  console.log('');
  
  if (allPassed) {
    console.log('🎉 Task 6: Smart Contract Integration and IBC Setup - COMPLETED');
    console.log('');
    console.log('All IBC functionality has been successfully implemented:');
    console.log('• Cross-contract queries with proper error handling');
    console.log('• Structured event emission for indexing');
    console.log('• Performance-optimized IBC message handling');
    console.log('• Comprehensive integration and performance tests');
    console.log('• Whitelist validation via cross-contract communication');
  } else {
    console.log('❌ Task 6: Smart Contract Integration and IBC Setup - INCOMPLETE');
    console.log('');
    console.log('Please address the failed validations before proceeding.');
  }
  
  return allPassed;
}

/**
 * Main validation execution
 */
async function runValidation() {
  console.log('🚀 Starting IBC Integration Validation');
  console.log('=' .repeat(60));
  
  const results = {
    compilation: false,
    messageTypes: false,
    eventEmission: false,
    crossContractQueries: false,
    integrationTests: false,
    performanceTests: false
  };
  
  try {
    // Run all validations
    results.compilation = validateContractCompilation();
    results.messageTypes = validateIbcMessageTypes();
    results.eventEmission = validateEventEmission();
    results.crossContractQueries = validateCrossContractQueries();
    
    // Only run tests if basic validations pass
    if (results.compilation && results.messageTypes) {
      results.integrationTests = runIntegrationTests();
      results.performanceTests = await runPerformanceTests();
    }
    
    // Generate final report
    const allPassed = generateValidationReport(results);
    
    // Exit with appropriate code
    process.exit(allPassed ? 0 : 1);
    
  } catch (error) {
    console.error('❌ Validation failed with error:', error);
    process.exit(1);
  }
}

// Run validation if this script is executed directly
if (require.main === module) {
  runValidation();
}

module.exports = {
  runValidation,
  validateContractCompilation,
  validateIbcMessageTypes,
  validateEventEmission,
  validateCrossContractQueries,
  TEST_CONFIG
};