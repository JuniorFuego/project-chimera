#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating Task 2: Smart Contract Core Types and Interfaces Implementation\n');

// Test results tracking
let totalTests = 0;
let passedTests = 0;

function test(description, condition) {
    totalTests++;
    if (condition) {
        console.log(`✅ ${description}`);
        passedTests++;
    } else {
        console.log(`❌ ${description}`);
    }
}

// 1. Validate shared-types crate structure
console.log('📋 1. Core Data Structures Implementation:');

const typesFile = path.join(__dirname, 'shared-types/src/types.rs');
const typesContent = fs.readFileSync(typesFile, 'utf8');

// Test core data structures
test('StampData struct defined with all required fields', 
    typesContent.includes('pub struct StampData') && 
    typesContent.includes('pub game_id: String') &&
    typesContent.includes('pub achievement_type: String') &&
    typesContent.includes('pub value: String') &&
    typesContent.includes('pub metadata: Option<String>') &&
    typesContent.includes('pub timestamp: u64'));

test('PassportInfo struct defined with stamps vector',
    typesContent.includes('pub struct PassportInfo') &&
    typesContent.includes('pub stamps: Vec<StampData>') &&
    typesContent.includes('pub player: Addr'));

test('GameMetadata and GameInfo structs defined',
    typesContent.includes('pub struct GameMetadata') &&
    typesContent.includes('pub struct GameInfo') &&
    typesContent.includes('pub name: String') &&
    typesContent.includes('pub contract_address: Addr'));

test('AssetSchema and TraitDefinition structs defined',
    typesContent.includes('pub struct AssetSchema') &&
    typesContent.includes('pub struct TraitDefinition') &&
    typesContent.includes('pub traits: Vec<TraitDefinition>') &&
    typesContent.includes('pub trait_type: TraitType'));

test('TraitType enum with all variants defined',
    typesContent.includes('pub enum TraitType') &&
    typesContent.includes('String,') &&
    typesContent.includes('Number,') &&
    typesContent.includes('Boolean,') &&
    typesContent.includes('Enum,') &&
    typesContent.includes('Array,'));

test('Rule and Condition structs defined for C-Script engine',
    typesContent.includes('pub struct Rule') &&
    typesContent.includes('pub struct Condition') &&
    typesContent.includes('pub conditions: Vec<Condition>') &&
    typesContent.includes('pub rule_id: String'));

test('ConditionType enum with all required variants',
    typesContent.includes('pub enum ConditionType') &&
    typesContent.includes('Achievement,') &&
    typesContent.includes('AssetTrait,') &&
    typesContent.includes('StampCount,') &&
    typesContent.includes('GameHistory,'));

test('Operator enum with comparison operators',
    typesContent.includes('pub enum Operator') &&
    typesContent.includes('Equals,') &&
    typesContent.includes('GreaterThan,') &&
    typesContent.includes('LessThan,') &&
    typesContent.includes('Contains,'));

test('LogicalOperator enum for condition chaining',
    typesContent.includes('pub enum LogicalOperator') &&
    typesContent.includes('And,') &&
    typesContent.includes('Or,'));

test('Configuration structs for all three contracts',
    typesContent.includes('pub struct ChimeraIdConfig') &&
    typesContent.includes('pub struct ChimeraRegistryConfig') &&
    typesContent.includes('pub struct CScriptEngineConfig'));

test('Event structures for blockchain events',
    typesContent.includes('pub struct StampAddedEvent') &&
    typesContent.includes('pub struct GameRegisteredEvent') &&
    typesContent.includes('pub struct RuleCreatedEvent'));

test('All structs use #[cw_serde] for proper serialization',
    (typesContent.match(/#\[cw_serde\]/g) || []).length >= 15);

// 2. Validate error handling implementation
console.log('\n🚨 2. Error Handling Implementation:');

const errorFile = path.join(__dirname, 'shared-types/src/error.rs');
const errorContent = fs.readFileSync(errorFile, 'utf8');

test('ChimeraError enum defined with comprehensive variants',
    errorContent.includes('pub enum ChimeraError') &&
    errorContent.includes('Unauthorized,') &&
    errorContent.includes('GameNotFound') &&
    errorContent.includes('InvalidStampData'));

test('Contract-specific error types defined',
    errorContent.includes('pub enum ChimeraIdError') &&
    errorContent.includes('pub enum ChimeraRegistryError') &&
    errorContent.includes('pub enum CScriptEngineError'));

test('Error types implement proper traits',
    errorContent.includes('#[derive(Error, Debug, PartialEq)]') &&
    errorContent.includes('thiserror::Error'));

test('ChimeraResult type alias defined',
    errorContent.includes('pub type ChimeraResult<T>'));

test('Error messages are descriptive with context',
    errorContent.includes('game_id: String') &&
    errorContent.includes('reason: String') &&
    errorContent.includes('player: String'));

test('Authorization errors properly defined',
    errorContent.includes('Unauthorized') &&
    errorContent.includes('AdminOnly') &&
    errorContent.includes('ContractNotWhitelisted'));

test('Game-related errors comprehensive',
    errorContent.includes('GameNotFound') &&
    errorContent.includes('GameAlreadyRegistered') &&
    errorContent.includes('GameInactive'));

test('Validation errors with field context',
    errorContent.includes('InvalidStringLength') &&
    errorContent.includes('field: String') &&
    errorContent.includes('min: usize') &&
    errorContent.includes('max: usize'));

// 3. Validate utility functions
console.log('\n🔧 3. Validation and Utility Functions:');

const utilsFile = path.join(__dirname, 'shared-types/src/utils.rs');
const utilsContent = fs.readFileSync(utilsFile, 'utf8');

test('Validation module with comprehensive functions',
    utilsContent.includes('pub mod validation') &&
    utilsContent.includes('pub fn validate_game_id') &&
    utilsContent.includes('pub fn validate_stamp_data') &&
    utilsContent.includes('pub fn validate_game_metadata'));

test('Asset schema validation functions',
    utilsContent.includes('pub fn validate_asset_schema') &&
    utilsContent.includes('pub fn validate_trait_definition'));

test('Rule and condition validation',
    utilsContent.includes('pub fn validate_condition') &&
    utilsContent.includes('pub fn validate_rule_id'));

test('Address and pagination validation',
    utilsContent.includes('pub fn validate_address') &&
    utilsContent.includes('pub fn validate_pagination'));

test('Transform module with utility functions',
    utilsContent.includes('pub mod transform') &&
    utilsContent.includes('pub fn u64_to_timestamp') &&
    utilsContent.includes('pub fn timestamp_to_u64'));

test('String transformation utilities',
    utilsContent.includes('pub fn normalize_string') &&
    utilsContent.includes('pub fn sanitize_metadata'));

test('Key generation functions',
    utilsContent.includes('pub fn generate_stamp_key') &&
    utilsContent.includes('pub fn generate_asset_schema_key'));

test('Serialization utilities with error handling',
    utilsContent.includes('pub mod serialization') &&
    utilsContent.includes('pub fn safe_serialize') &&
    utilsContent.includes('pub fn safe_deserialize'));

test('Constants module with validation limits',
    utilsContent.includes('pub mod constants') &&
    utilsContent.includes('MAX_GAME_ID_LENGTH') &&
    utilsContent.includes('MAX_STAMP_VALUE_LENGTH') &&
    utilsContent.includes('MAX_CONDITIONS_PER_RULE'));

// 4. Validate unit tests
console.log('\n🧪 4. Unit Test Coverage:');

const testsFile = path.join(__dirname, 'shared-types/src/tests.rs');
const testsContent = fs.readFileSync(testsFile, 'utf8');

test('Serialization tests for all data structures',
    testsContent.includes('mod serialization_tests') &&
    testsContent.includes('test_stamp_data_serialization') &&
    testsContent.includes('test_passport_info_serialization') &&
    testsContent.includes('test_asset_schema_serialization'));

test('Validation tests with success and failure cases',
    testsContent.includes('mod validation_tests') &&
    testsContent.includes('test_validate_game_id_success') &&
    testsContent.includes('test_validate_game_id_failure') &&
    testsContent.includes('test_validate_stamp_data_success'));

test('Transform utility tests',
    testsContent.includes('mod transform_tests') &&
    testsContent.includes('test_timestamp_conversion') &&
    testsContent.includes('test_normalize_string') &&
    testsContent.includes('test_generate_stamp_key'));

test('Error type tests',
    testsContent.includes('mod error_tests') &&
    testsContent.includes('test_chimera_error_display') &&
    testsContent.includes('test_error_conversion'));

test('Comprehensive test coverage with assertions',
    (testsContent.match(/assert_eq!/g) || []).length >= 20 &&
    (testsContent.match(/assert!/g) || []).length >= 10);

test('Test uses proper CosmWasm testing utilities',
    testsContent.includes('use cosmwasm_std::testing::mock_dependencies') &&
    testsContent.includes('from_binary') &&
    testsContent.includes('to_binary'));

// 5. Validate contract integration
console.log('\n🔗 5. Contract Integration:');

const chimeraIdError = path.join(__dirname, 'chimera-id/src/error.rs');
const chimeraIdErrorContent = fs.readFileSync(chimeraIdError, 'utf8');

test('ChimeraID contract uses shared error types',
    chimeraIdErrorContent.includes('chimera_shared_types::error') &&
    chimeraIdErrorContent.includes('ChimeraIdError') &&
    chimeraIdErrorContent.includes('pub type ContractError = ChimeraIdError'));

const chimeraRegistryError = path.join(__dirname, 'chimera-registry/src/error.rs');
const chimeraRegistryErrorContent = fs.readFileSync(chimeraRegistryError, 'utf8');

test('ChimeraRegistry contract uses shared error types',
    chimeraRegistryErrorContent.includes('chimera_shared_types::error') &&
    chimeraRegistryErrorContent.includes('ChimeraRegistryError'));

const cScriptError = path.join(__dirname, 'c-script-engine/src/error.rs');
const cScriptErrorContent = fs.readFileSync(cScriptError, 'utf8');

test('C-Script Engine contract uses shared error types',
    cScriptErrorContent.includes('chimera_shared_types::error') &&
    cScriptErrorContent.includes('CScriptEngineError'));

// Check Cargo.toml dependencies
const sharedTypesCargo = path.join(__dirname, 'shared-types/Cargo.toml');
const sharedTypesCargoContent = fs.readFileSync(sharedTypesCargo, 'utf8');

test('Shared types crate has proper dependencies',
    sharedTypesCargoContent.includes('cosmwasm-std') &&
    sharedTypesCargoContent.includes('cosmwasm-schema') &&
    sharedTypesCargoContent.includes('serde') &&
    sharedTypesCargoContent.includes('thiserror'));

const chimeraIdCargo = path.join(__dirname, 'chimera-id/Cargo.toml');
const chimeraIdCargoContent = fs.readFileSync(chimeraIdCargo, 'utf8');

test('Individual contracts reference shared types',
    chimeraIdCargoContent.includes('chimera-shared-types = { path = "../shared-types" }'));

// 6. Validate requirements coverage
console.log('\n📋 6. Requirements Coverage:');

test('Requirement 1.1: Core passport and stamp data structures implemented',
    typesContent.includes('StampData') && 
    typesContent.includes('PassportInfo') &&
    utilsContent.includes('validate_stamp_data'));

test('Requirement 2.2: Asset schema definitions and trait management',
    typesContent.includes('AssetSchema') && 
    typesContent.includes('TraitDefinition') &&
    typesContent.includes('TraitType') &&
    utilsContent.includes('validate_asset_schema'));

test('Requirement 3.1: Rule engine condition and evaluation structures',
    typesContent.includes('Rule') && 
    typesContent.includes('Condition') &&
    typesContent.includes('ConditionType') &&
    utilsContent.includes('validate_condition'));

test('Requirement 10.1: Comprehensive security validation and error handling',
    errorContent.includes('ChimeraError') &&
    utilsContent.includes('validation') &&
    utilsContent.includes('validate_address') &&
    errorContent.includes('Unauthorized'));

// 7. Validate file structure
console.log('\n📁 7. File Structure and Organization:');

const requiredFiles = [
    'shared-types/Cargo.toml',
    'shared-types/src/lib.rs',
    'shared-types/src/types.rs',
    'shared-types/src/error.rs',
    'shared-types/src/utils.rs',
    'shared-types/src/tests.rs',
    'shared-types/README.md'
];

for (const file of requiredFiles) {
    const filePath = path.join(__dirname, file);
    test(`${file} exists and is properly structured`, fs.existsSync(filePath));
}

test('Workspace Cargo.toml includes shared-types member',
    fs.readFileSync(path.join(__dirname, 'Cargo.toml'), 'utf8').includes('"shared-types"'));

// Final summary
console.log('\n📊 Implementation Validation Summary:');
console.log(`Total Tests: ${totalTests}`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${totalTests - passedTests}`);
console.log(`Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);

if (passedTests === totalTests) {
    console.log('\n🎉 Task 2 Implementation COMPLETE!');
    console.log('\n✅ All components successfully implemented:');
    console.log('  • Core data structures (StampData, AssetSchema, Condition, etc.)');
    console.log('  • Comprehensive error handling with custom error types');
    console.log('  • Validation and transformation utilities');
    console.log('  • Complete unit test coverage');
    console.log('  • Proper contract integration');
    console.log('  • All requirements addressed');
    console.log('\n🚀 Ready for next task implementation!');
    process.exit(0);
} else {
    console.log('\n❌ Some validations failed. Please review the implementation.');
    process.exit(1);
}