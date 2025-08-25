// Basic UI Test Script for LogRhythm JSON Policy Builder
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Create directory for screenshots if it doesn't exist
const outputDir = path.join(__dirname, 'ui-test-results');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function runBasicTests() {
  console.log('Starting basic UI tests for LogRhythm JSON Policy Builder...');
  
  // Define viewports for testing responsive design
  const viewports = [
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 667 }
  ];
  
  // Launch browser
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  // Define issues array
  const issues = [];
  
  try {
    const page = await browser.newPage();
    
    // Test main wizard components
    console.log('\nTesting main wizard components...');
    
    // Desktop viewport
    await page.setViewport({ width: viewports[0].width, height: viewports[0].height });
    
    // Navigate to the wizard
    console.log('\nNavigating to the wizard application...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle0', timeout: 30000 });
    
    // Take screenshot of the main page
    const mainScreenshot = path.join(outputDir, 'main-wizard-desktop.png');
    await page.screenshot({ path: mainScreenshot, fullPage: true });
    console.log(`Main wizard screenshot saved: ${mainScreenshot}`);
    
    // Check if dark mode is applied
    const isDarkMode = await page.evaluate(() => {
      return document.documentElement.classList.contains('body--dark') || 
             document.body.classList.contains('body--dark');
    });
    
    if (!isDarkMode) {
      issues.push('Dark mode is not properly applied to the main wizard page');
    } else {
      console.log('Dark mode is properly applied to the main wizard page');
    }
    
    // Test the help panel if it exists
    const helpButtonExists = await page.evaluate(() => {
      const helpButtons = Array.from(document.querySelectorAll('button')).filter(button => {
        return button.textContent.toLowerCase().includes('help') || 
               button.getAttribute('aria-label')?.toLowerCase().includes('help');
      });
      return helpButtons.length > 0;
    });
    
    if (helpButtonExists) {
      console.log('\nHelp button found, testing help panel...');
      
      // Click the help button (finding it by text)
      await page.evaluate(() => {
        const helpButtons = Array.from(document.querySelectorAll('button')).filter(button => {
          return button.textContent.toLowerCase().includes('help') || 
                 button.getAttribute('aria-label')?.toLowerCase().includes('help');
        });
        if (helpButtons.length > 0) helpButtons[0].click();
      });
      
      await page.waitForTimeout(1000);
      
      // Check if help panel opened
      const helpPanelVisible = await page.evaluate(() => {
        const helpPanel = document.querySelector('.wizard-help-panel') || 
                          document.querySelector('.help-panel');
        return helpPanel && window.getComputedStyle(helpPanel).display !== 'none';
      });
      
      if (helpPanelVisible) {
        console.log('Help panel successfully opened');
        
        // Take screenshot with help panel open
        const helpPanelScreenshot = path.join(outputDir, 'help-panel-open.png');
        await page.screenshot({ path: helpPanelScreenshot, fullPage: true });
        console.log(`Help panel screenshot saved: ${helpPanelScreenshot}`);
      } else {
        issues.push('Help panel did not open when help button was clicked');
      }
    } else {
      issues.push('Help button not found on the main wizard page');
    }
    
    // Test specific wizard steps
    const stepsToTest = [
      { name: 'FilterConfig', path: '#/wizard/filter-config' },
      { name: 'Mapping', path: '#/wizard/mapping' },
      { name: 'Export', path: '#/wizard/export' }
    ];
    
    // Test on different viewports
    for (const viewport of viewports) {
      console.log(`\nTesting on ${viewport.name} viewport (${viewport.width}x${viewport.height})...`);
      await page.setViewport({ width: viewport.width, height: viewport.height });
      
      for (const step of stepsToTest) {
        console.log(`\nTesting ${step.name} step on ${viewport.name}...`);
        
        // Navigate to the step
        await page.goto(`http://localhost:8080/`, { 
          waitUntil: 'networkidle0',
          timeout: 30000
        });
        
        // Take screenshot
        const stepScreenshot = path.join(outputDir, `${step.name}-${viewport.name}.png`);
        await page.screenshot({ path: stepScreenshot, fullPage: true });
        console.log(`${step.name} screenshot saved on ${viewport.name}: ${stepScreenshot}`);
        
        // Check for UI issues on this viewport
        const viewportIssues = await checkForUiIssues(page, step.name, viewport.name);
        issues.push(...viewportIssues);
      }
    }
    
    // Check for accessibility issues
    console.log('\nChecking for accessibility issues...');
    const accessibilityIssues = await page.evaluate(() => {
      // Basic accessibility checks
      const issues = [];
      
      // Check for contrast issues
      const elements = document.querySelectorAll('button, a, input, p, span, h1, h2, h3, h4, h5, h6');
      for (const element of elements) {
        const style = window.getComputedStyle(element);
        const bgColor = style.backgroundColor;
        const textColor = style.color;
        
        // If both are the same or very similar, it's likely a contrast issue
        if (bgColor === textColor) {
          issues.push(`Contrast issue: ${element.tagName} with text "${element.textContent.substring(0, 20)}..."`);
        }
      }
      
      // Check for missing alt text on images
      const images = document.querySelectorAll('img');
      for (const img of images) {
        if (!img.alt) {
          issues.push(`Missing alt text on image: ${img.src}`);
        }
      }
      
      // Check for font size issues
      const smallTextElements = Array.from(elements).filter(el => {
        const fontSize = parseInt(window.getComputedStyle(el).fontSize);
        return fontSize < 12; // Small text threshold
      });
      
      if (smallTextElements.length > 0) {
        issues.push(`${smallTextElements.length} elements have font size less than 12px`);
      }
      
      return issues;
    });
    
    issues.push(...accessibilityIssues);
    
    // Generate report
    const report = {
      timestamp: new Date().toISOString(),
      viewportsTested: viewports.map(v => `${v.name} (${v.width}x${v.height})`),
      componentsTested: ['WizardContainer', 'WizardHelp', 'FilterConfig', 'Mapping', 'Export'],
      screenshots: fs.readdirSync(outputDir).filter(file => file.endsWith('.png')),
      issues: issues
    };
    
    // Save report
    fs.writeFileSync(
      path.join(outputDir, 'basic-ui-test-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    console.log('\nTest Summary:');
    console.log(`- Components tested: ${report.componentsTested.length}`);
    console.log(`- Viewports tested: ${report.viewportsTested.length}`);
    console.log(`- Screenshots captured: ${report.screenshots.length}`);
    console.log(`- Issues found: ${issues.length}`);
    
    if (issues.length > 0) {
      console.log('\nIssues found:');
      issues.forEach((issue, i) => {
        console.log(`${i+1}. ${issue}`);
      });
    }
    
    console.log(`\nDetailed report saved to: ${path.join(outputDir, 'basic-ui-test-report.json')}`);
    
  } catch (error) {
    console.error('Test failed with error:', error);
  } finally {
    await browser.close();
    console.log('\nBasic UI tests completed');
  }
}

// Helper function to check for UI issues
async function checkForUiIssues(page, stepName, viewportName) {
  const issues = [];
  
  // Check for horizontal overflow
  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.body.scrollWidth > window.innerWidth;
  });
  
  if (hasHorizontalOverflow) {
    issues.push(`Horizontal overflow detected on ${stepName} step (${viewportName})`);
  }
  
  // Check for element spacing issues
  const hasSpacingIssues = await page.evaluate(() => {
    const elements = document.querySelectorAll('.q-card, .q-btn, .q-field');
    let issues = [];
    
    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      
      // Check if element is at the edge of the viewport
      if (rect.left < 8 || rect.right > window.innerWidth - 8) {
        issues.push(`Element too close to edge: ${el.className}`);
      }
    }
    
    return issues.length > 0;
  });
  
  if (hasSpacingIssues) {
    issues.push(`Spacing issues detected on ${stepName} step (${viewportName})`);
  }
  
  // Check for theme consistency
  const hasThemeIssues = await page.evaluate(() => {
    // Expected dark theme background colors (approximate)
    const darkThemeColors = [
      'rgb(18, 18, 18)',
      'rgb(30, 30, 30)',
      'rgb(33, 33, 33)',
      'rgb(40, 40, 40)',
      'rgb(48, 48, 48)',
      'rgba(0, 0, 0'  // For partially transparent blacks
    ];
    
    // Check background colors of main components
    const mainComponents = document.querySelectorAll('.q-page, .q-card, .q-drawer, .q-toolbar');
    let nonDarkElements = [];
    
    for (const el of mainComponents) {
      const bgColor = window.getComputedStyle(el).backgroundColor;
      const isDarkThemeColor = darkThemeColors.some(color => bgColor.startsWith(color));
      
      if (!isDarkThemeColor && bgColor !== 'transparent' && bgColor !== 'rgba(0, 0, 0, 0)') {
        nonDarkElements.push(`${el.className}: ${bgColor}`);
      }
    }
    
    return nonDarkElements;
  });
  
  if (hasThemeIssues.length > 0) {
    issues.push(`Theme consistency issues on ${stepName} step (${viewportName}): ${hasThemeIssues.length} elements with non-dark theme colors`);
  }
  
  return issues;
}

// Run the tests
runBasicTests();