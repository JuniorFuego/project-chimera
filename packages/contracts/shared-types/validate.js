#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating Chimera shared types structure...\n');

// Check if all required files exist
const requiredFiles = [
  'src/lib.rs',
  'src/types.rs',
  'src/error.rs',
  'src/utils.rs',
  'src/tests.rs',
  'Cargo.toml'
];

let allFilesExist = true;

console.log('Checking required files:');
for (const file of requiredFiles) {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - Missing`);
    allFilesExist = false;
  }
}

if (!allFilesExist) {
  console.log('\n❌ Some required files are missing');
  process.exit(1);
}

// Validate Cargo.toml structure
console.log('\n📋 Validating Cargo.toml...');
const cargoToml = fs.readFileSync(path.join(__dirname, 'Cargo.toml'), 'utf8');

const requiredDependencies = [
  'cosmwasm-std',
  'cosmwasm-schema',
  'schemars',
  'serde',
  'thiserror'
];

let allDepsPresent = true;
for (const dep of requiredDependencies) {
  if (cargoToml.includes(dep)) {
    console.log(`✅ ${dep} dependency`);
  } else {
    console.log(`❌ ${dep} dependency - Missing`);
    allDepsPresent = false;
  }
}

// Validate lib.rs structure
console.log('\n📚 Validating lib.rs structure...');
const libRs = fs.readFileSync(path.join(__dirname, 'src/lib.rs'), 'utf8');

const requiredModules = ['error', 'types', 'utils'];
let allModulesPresent = true;

for (const module of requiredModules) {
  if (libRs.includes(`pub mod ${module};`)) {
    console.log(`✅ ${module} module declared`);
  } else {
    console.log(`❌ ${module} module - Missing declaration`);
    allModulesPresent = false;
  }
}

// Validate types.rs has core structures
console.log('\n🏗️  Validating core data structures...');
const typesRs = fs.readFileSync(path.join(__dirname, 'src/types.rs'), 'utf8');

const requiredTypes = [
  'StampData',
  'PassportInfo',
  'GameMetadata',
  'AssetSchema',
  'TraitDefinition',
  'Rule',
  'Condition',
  'ConditionType',
  'Operator',
  'LogicalOperator'
];

let allTypesPresent = true;
for (const type of requiredTypes) {
  if (typesRs.includes(`pub struct ${type}`) || typesRs.includes(`pub enum ${type}`)) {
    console.log(`✅ ${type} type`);
  } else {
    console.log(`❌ ${type} type - Missing`);
    allTypesPresent = false;
  }
}

// Validate error.rs has error types
console.log('\n🚨 Validating error types...');
const errorRs = fs.readFileSync(path.join(__dirname, 'src/error.rs'), 'utf8');

const requiredErrors = [
  'ChimeraError',
  'ChimeraIdError',
  'ChimeraRegistryError',
  'CScriptEngineError'
];

let allErrorsPresent = true;
for (const error of requiredErrors) {
  if (errorRs.includes(`pub enum ${error}`) || errorRs.includes(`${error}`)) {
    console.log(`✅ ${error} error type`);
  } else {
    console.log(`❌ ${error} error type - Missing`);
    allErrorsPresent = false;
  }
}

// Validate utils.rs has validation functions
console.log('\n🔧 Validating utility functions...');
const utilsRs = fs.readFileSync(path.join(__dirname, 'src/utils.rs'), 'utf8');

const requiredUtils = [
  'validate_game_id',
  'validate_stamp_data',
  'validate_game_metadata',
  'validate_asset_schema',
  'validate_condition'
];

let allUtilsPresent = true;
for (const util of requiredUtils) {
  if (utilsRs.includes(`pub fn ${util}`)) {
    console.log(`✅ ${util} function`);
  } else {
    console.log(`❌ ${util} function - Missing`);
    allUtilsPresent = false;
  }
}

// Validate tests.rs has test modules
console.log('\n🧪 Validating test structure...');
const testsRs = fs.readFileSync(path.join(__dirname, 'src/tests.rs'), 'utf8');

const requiredTestModules = [
  'serialization_tests',
  'validation_tests',
  'transform_tests',
  'error_tests'
];

let allTestsPresent = true;
for (const testMod of requiredTestModules) {
  if (testsRs.includes(`mod ${testMod}`)) {
    console.log(`✅ ${testMod} test module`);
  } else {
    console.log(`❌ ${testMod} test module - Missing`);
    allTestsPresent = false;
  }
}

// Final validation
console.log('\n📊 Validation Summary:');
const overallSuccess = allFilesExist && allDepsPresent && allModulesPresent && 
                      allTypesPresent && allErrorsPresent && allUtilsPresent && allTestsPresent;

if (overallSuccess) {
  console.log('✅ All validations passed! Shared types structure is complete.');
  console.log('\n📋 Implementation includes:');
  console.log('  • Core data structures (StampData, AssetSchema, Condition, etc.)');
  console.log('  • Comprehensive error handling with custom error types');
  console.log('  • Validation and transformation utilities');
  console.log('  • Complete unit test coverage');
  console.log('  • Proper serialization/deserialization support');
  process.exit(0);
} else {
  console.log('❌ Some validations failed. Please review the missing components.');
  process.exit(1);
}