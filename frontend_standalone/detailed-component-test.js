// Detailed Component Test Script for LogRhythm JSON Policy Builder
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Create directory for test results if it doesn't exist
const outputDir = path.join(__dirname, 'ui-test-results');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function runDetailedTests() {
  console.log('Starting detailed component tests for LogRhythm JSON Policy Builder...');
  
  // Define components to test in detail (focused on recent changes)
  const componentsToTest = [
    { 
      name: 'WizardContainer', 
      path: '#/wizard',
      description: 'The main container for the wizard application',
      selectors: ['.wizard-container', '.wizard-header', '.wizard-footer', '.wizard-content']
    },
    { 
      name: 'WizardHelp', 
      path: '#/wizard',
      description: 'The help panel component',
      selectors: ['.wizard-help-panel', '.help-panel', '.help-content']
    },
    { 
      name: 'FilterConfig', 
      path: '#/wizard/filter-config',
      description: 'Filter configuration step',
      selectors: ['.filter-config', '.filter-rule-builder', '.filter-rules']
    },
    { 
      name: 'Mapping', 
      path: '#/wizard/mapping',
      description: 'Field mapping step',
      selectors: ['.mapping-container', '.schema-field-mapper', '.mapping-fields']
    },
    { 
      name: 'Export', 
      path: '#/wizard/export',
      description: 'Export configuration step',
      selectors: ['.export-container', '.export-options', '.export-preview']
    }
  ];

  // Launch browser
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    // Create a new page
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Test results
    const results = {
      timestamp: new Date().toISOString(),
      componentDetails: [],
      themeConsistency: [],
      responsiveDesign: [],
      accessibility: [],
      usabilityIssues: []
    };
    
    // Test each component
    for (const component of componentsToTest) {
      console.log(`\nTesting component: ${component.name} (${component.description})`);
      
      // Navigate to the component's page
      console.log(`  Navigating to: http://localhost:8080/${component.path}`);
      await page.goto(`http://localhost:8080/${component.path}`, { 
        waitUntil: 'networkidle0',
        timeout: 30000
      });
      
      // Take a screenshot of the component
      const screenshotPath = path.join(outputDir, `${component.name}-detailed.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`  Screenshot saved: ${screenshotPath}`);
      
      // Check if the component is visible
      const visibilityResults = await page.evaluate((selectors) => {
        const results = {};
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          results[selector] = {
            exists: !!element,
            visible: element ? 
              window.getComputedStyle(element).display !== 'none' && 
              window.getComputedStyle(element).visibility !== 'hidden' : 
              false
          };
        }
        return results;
      }, component.selectors);
      
      // Add component details to results
      const componentDetail = {
        name: component.name,
        path: component.path,
        selectors: visibilityResults,
        screenshot: path.basename(screenshotPath)
      };
      
      results.componentDetails.push(componentDetail);
      
      // Log visibility results
      console.log('  Component visibility check:');
      for (const [selector, result] of Object.entries(visibilityResults)) {
        const status = result.exists ? 
          (result.visible ? 'Visible' : 'Hidden') : 
          'Not found';
        console.log(`    ${selector}: ${status}`);
      }
      
      // Check theme consistency
      console.log('  Checking theme consistency...');
      const themeResults = await page.evaluate((selectors) => {
        const results = {
          darkThemeApplied: document.documentElement.classList.contains('body--dark') || 
                           document.body.classList.contains('body--dark'),
          inconsistentElements: []
        };
        
        // Expected dark theme colors
        const darkThemeColors = [
          'rgb(18, 18, 18)',
          'rgb(26, 26, 26)',
          'rgb(30, 30, 30)',
          'rgb(33, 33, 33)',
          'rgb(37, 37, 37)',
          'rgb(40, 40, 40)',
          'rgb(48, 48, 48)',
          'rgb(66, 66, 66)',
          'rgba(0, 0, 0'
        ];
        
        // Check all component elements and their children
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          if (!element) continue;
          
          const elementsToCheck = [element, ...Array.from(element.querySelectorAll('*'))];
          
          for (const el of elementsToCheck) {
            const style = window.getComputedStyle(el);
            const bgColor = style.backgroundColor;
            
            // Skip transparent elements
            if (bgColor === 'transparent' || bgColor === 'rgba(0, 0, 0, 0)') continue;
            
            // Check if background color matches dark theme
            const isDarkThemeColor = darkThemeColors.some(color => bgColor.startsWith(color));
            
            if (!isDarkThemeColor) {
              results.inconsistentElements.push({
                element: el.tagName + (el.className ? '.' + el.className.replace(/ /g, '.') : ''),
                backgroundColor: bgColor,
                textContent: el.textContent ? el.textContent.substring(0, 30) : ''
              });
            }
          }
        }
        
        return results;
      }, component.selectors);
      
      // Add theme results to overall results
      results.themeConsistency.push({
        component: component.name,
        darkThemeApplied: themeResults.darkThemeApplied,
        inconsistentElements: themeResults.inconsistentElements
      });
      
      // Log theme results
      console.log(`    Dark theme applied: ${themeResults.darkThemeApplied ? 'Yes' : 'No'}`);
      console.log(`    Inconsistent elements: ${themeResults.inconsistentElements.length}`);
      
      // Check responsive design (test on tablet viewport)
      console.log('  Testing responsive design on tablet viewport...');
      await page.setViewport({ width: 768, height: 1024 });
      
      // Reload page with new viewport
      await page.goto(`http://localhost:8080/${component.path}`, { 
        waitUntil: 'networkidle0',
        timeout: 30000
      });
      
      // Take screenshot on tablet
      const tabletScreenshotPath = path.join(outputDir, `${component.name}-tablet.png`);
      await page.screenshot({ path: tabletScreenshotPath, fullPage: true });
      
      // Check for responsive design issues
      const responsiveIssues = await page.evaluate(() => {
        const issues = [];
        
        // Check for horizontal overflow
        if (document.body.scrollWidth > window.innerWidth) {
          issues.push('Horizontal overflow detected on tablet viewport');
        }
        
        // Check for elements that may be too wide
        const elements = document.querySelectorAll('.q-card, .q-table, img');
        for (const el of elements) {
          const rect = el.getBoundingClientRect();
          if (rect.width > window.innerWidth) {
            issues.push(`Element too wide for viewport: ${el.tagName}${el.className ? '.' + el.className.split(' ')[0] : ''}`);
          }
        }
        
        // Check for text overflow
        const textElements = document.querySelectorAll('h1, h2, h3, p, span, button, .q-field__label');
        for (const el of textElements) {
          if (el.scrollWidth > el.clientWidth) {
            issues.push(`Text overflow detected in: ${el.tagName}${el.className ? '.' + el.className.split(' ')[0] : ''}`);
          }
        }
        
        return issues;
      });
      
      // Add responsive issues to results
      results.responsiveDesign.push({
        component: component.name,
        tabletScreenshot: path.basename(tabletScreenshotPath),
        issues: responsiveIssues
      });
      
      // Log responsive issues
      if (responsiveIssues.length > 0) {
        console.log(`    Found ${responsiveIssues.length} responsive design issues:`);
        responsiveIssues.forEach(issue => console.log(`      - ${issue}`));
      } else {
        console.log('    No responsive design issues found on tablet viewport');
      }
      
      // Check for mobile viewport
      console.log('  Testing responsive design on mobile viewport...');
      await page.setViewport({ width: 375, height: 667 });
      
      // Reload page with new viewport
      await page.goto(`http://localhost:8080/${component.path}`, { 
        waitUntil: 'networkidle0',
        timeout: 30000
      });
      
      // Take screenshot on mobile
      const mobileScreenshotPath = path.join(outputDir, `${component.name}-mobile.png`);
      await page.screenshot({ path: mobileScreenshotPath, fullPage: true });
      
      // Check for mobile-specific issues
      const mobileIssues = await page.evaluate(() => {
        const issues = [];
        
        // Check for horizontal overflow
        if (document.body.scrollWidth > window.innerWidth) {
          issues.push('Horizontal overflow detected on mobile viewport');
        }
        
        // Check for touch target size (buttons and links should be at least 44x44px)
        const touchTargets = document.querySelectorAll('button, a, .q-btn, [role="button"]');
        for (const target of touchTargets) {
          const rect = target.getBoundingClientRect();
          if (rect.width < 44 || rect.height < 44) {
            issues.push(`Touch target too small: ${target.tagName}${target.className ? '.' + target.className.split(' ')[0] : ''} (${Math.round(rect.width)}x${Math.round(rect.height)}px)`);
          }
        }
        
        return issues;
      });
      
      // Add mobile issues to results
      results.responsiveDesign.push({
        component: component.name,
        mobileScreenshot: path.basename(mobileScreenshotPath),
        issues: mobileIssues
      });
      
      // Log mobile issues
      if (mobileIssues.length > 0) {
        console.log(`    Found ${mobileIssues.length} mobile design issues:`);
        mobileIssues.forEach(issue => console.log(`      - ${issue}`));
      } else {
        console.log('    No mobile design issues found');
      }
      
      // Reset viewport to desktop for next component
      await page.setViewport({ width: 1920, height: 1080 });
    }
    
    // Save test results
    fs.writeFileSync(
      path.join(outputDir, 'detailed-component-test-results.json'),
      JSON.stringify(results, null, 2)
    );
    
    console.log('\nTest Summary:');
    console.log(`- Components tested: ${results.componentDetails.length}`);
    console.log(`- Theme consistency issues: ${results.themeConsistency.reduce((total, comp) => total + comp.inconsistentElements.length, 0)}`);
    
    const responsiveIssuesCount = results.responsiveDesign.reduce((total, comp) => {
      return total + (comp.issues ? comp.issues.length : 0);
    }, 0);
    console.log(`- Responsive design issues: ${responsiveIssuesCount}`);
    
    console.log(`\nDetailed results saved to: ${path.join(outputDir, 'detailed-component-test-results.json')}`);
    
  } catch (error) {
    console.error('Test failed with error:', error);
  } finally {
    await browser.close();
    console.log('\nDetailed component tests completed');
  }
}

// Run the tests
runDetailedTests();