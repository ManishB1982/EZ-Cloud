// @ts-check
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  await page.goto('http://localhost:8080/#/wizard');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000); // Wait for animations
  
  await page.screenshot({ path: 'test/wizard/wizard-main.png', fullPage: true });
  console.log('Screenshot captured');
  
  // Capture console logs
  page.on('console', msg => {
    console.log(`BROWSER CONSOLE [${msg.type()}]: ${msg.text()}`);
  });
  
  // Navigate through each step and take screenshots
  // Step 1 (already here)
  await page.screenshot({ path: 'test/wizard/step1.png', fullPage: true });
  
  // Go to Step 2
  await page.locator('button:has-text("Next")').click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'test/wizard/step2.png', fullPage: true });
  
  // Use sample data if available
  try {
    const useSampleDataBtn = await page.locator('button:has-text("Use Sample Data")');
    if (await useSampleDataBtn.isVisible()) {
      await useSampleDataBtn.click();
      await page.waitForTimeout(1000);
    }
  } catch (e) {
    console.log('Sample data button not found or not clickable');
  }
  
  // Go to Step 3
  try {
    await page.locator('button:has-text("Next")').click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test/wizard/step3.png', fullPage: true });
  } catch (e) {
    console.log('Could not navigate to Step 3');
  }
  
  // Go to Step 4
  try {
    await page.locator('button:has-text("Next")').click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test/wizard/step4.png', fullPage: true });
  } catch (e) {
    console.log('Could not navigate to Step 4');
  }
  
  // Go to Step 5
  try {
    await page.locator('button:has-text("Next")').click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test/wizard/step5.png', fullPage: true });
  } catch (e) {
    console.log('Could not navigate to Step 5');
  }
  
  // Go to Step 6
  try {
    await page.locator('button:has-text("Next")').click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test/wizard/step6.png', fullPage: true });
  } catch (e) {
    console.log('Could not navigate to Step 6');
  }
  
  console.log('All screenshots captured');
  await browser.close();
})();