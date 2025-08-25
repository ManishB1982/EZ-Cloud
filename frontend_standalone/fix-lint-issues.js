// Fix-lint-issues script to address ESLint errors in multiple files
const fs = require('fs');
const path = require('path');

console.log('Starting ESLint issues fix script...');

// Files that need fixes based on the ESLint output
const filesToFix = [
  'src/components/wizard/components/FilterRuleBuilder.vue',
  'src/components/wizard/components/SchemaFieldMapper.vue',
  'src/components/wizard/steps/Step2_DataUpload.vue',
  'src/components/wizard/steps/Step3_SchemaConfig.vue',
  'src/components/wizard/steps/Step5_Mapping.vue',
  'src/store/wizardModule.js'
];

// Function to fix trailing spaces
function fixTrailingSpaces(content) {
  // Replace trailing spaces at the end of lines
  return content.replace(/[ \t]+$/gm, '');
}

// Function to fix missing space before function parentheses
function fixSpaceBeforeFunctionParen(content) {
  // Add space before function parentheses
  return content.replace(/function\(/g, 'function (');
}

// Function to fix operator linebreak issues
function fixOperatorLinebreak(content) {
  // This is a simplistic fix that might need manual review
  return content.replace(/(\w+)\s*\?(\s*)/g, '$1\n  ? ');
}

// Function to fix ternary expressions
function fixMultilineTernary(content) {
  // This is a simplistic fix that might need manual review
  return content.replace(/\?\s*([^\n:]+)\s*:\s*([^\n;]+)/g, '?\n    $1\n    : $2');
}

// Process each file
filesToFix.forEach(filePath => {
  const fullPath = path.join(__dirname, filePath);
  
  try {
    console.log(`Processing ${filePath}...`);
    
    // Read the file
    let content = fs.readFileSync(fullPath, 'utf-8');
    
    // Apply fixes
    content = fixTrailingSpaces(content);
    content = fixSpaceBeforeFunctionParen(content);
    
    // Only apply more complex fixes to JavaScript files
    if (filePath.endsWith('.js')) {
      content = fixOperatorLinebreak(content);
      content = fixMultilineTernary(content);
    }
    
    // Write the fixed content back
    fs.writeFileSync(fullPath, content);
    
    console.log(`✓ Fixed ${filePath}`);
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error);
  }
});

console.log('ESLint fix script completed. You may still need to run ESLint to verify all issues are resolved.');