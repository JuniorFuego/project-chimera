import { test, expect, Page } from '@playwright/test';

test.describe('Developer Onboarding Flow', () => {
  const mockWalletAddress = 'cosmos1abc123def456ghi789jkl012mno345pqr678stu';
  const mockDeveloper = {
    displayName: 'Test Developer',
    email: 'test@example.com',
    organizationName: 'Test Studio'
  };

  test.beforeEach(async ({ page }) => {
    // Clear any existing auth state
    await page.evaluate(() => {
      localStorage.removeItem('chimera_dev_session');
    });
  });

  test('complete developer onboarding journey', async ({ page }) => {
    // Step 1: Navigate to dashboard (should redirect to login)
    await page.goto('/dashboard');
    
    // Should show login page
    await expect(page.getByText('Developer Access')).toBeVisible();
    await expect(page.getByText('Connect your wallet')).toBeVisible();

    // Step 2: Authenticate with wallet
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    
    // Should show signature step
    await expect(page.getByText('Sign the Message')).toBeVisible();
    await expect(page.getByText('Please sign the authentication message')).toBeVisible();
    
    // Sign the message
    await page.click('button:has-text(\"Sign Message\")');
    
    // Should show verification and then redirect to dashboard
    await expect(page.getByText('Verifying...')).toBeVisible();
    
    // Wait for dashboard to load
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
    await expect(page.getByText('Manage your Web3 gaming integrations')).toBeVisible();

    // Step 3: Verify dashboard shows correct data
    await expect(page.getByText('Registered Games')).toBeVisible();
    await expect(page.getByText('Asset Schemas')).toBeVisible();
    await expect(page.getByText('Total Players')).toBeVisible();
    await expect(page.getByText('Achievements')).toBeVisible();

    // Step 4: Test game registration workflow
    await page.click('button:has-text(\"Register New Game\")');
    
    // Should navigate to game registration
    await expect(page.getByText('Register Your Game')).toBeVisible();
    await expect(page.getByText('Basic Information')).toBeVisible();
    
    // Fill basic information
    await page.fill('input[placeholder=\"Enter your game name\"]', 'Test Cosmic Game');
    await page.selectOption('select', 'rpg');
    await page.fill('textarea[placeholder*=\"Describe your game\"]', 'A revolutionary Web3 RPG that combines traditional gaming mechanics with blockchain technology to create unique player experiences and cross-game interoperability.');
    await page.check('input[type=\"checkbox\"][value=\"web\"]');
    await page.check('input[type=\"checkbox\"][value=\"windows\"]');
    await page.fill('input[placeholder=\"https://yourgame.com\"]', 'https://testcosmicgame.com');
    
    // Proceed to technical step
    await page.click('button:has-text(\"Next →\")');
    
    // Technical configuration
    await expect(page.getByText('Technical Configuration')).toBeVisible();
    await page.fill('input[placeholder=\"cosmos1abc123...\"]', 'cosmos1testcontract123456789abcdef');
    
    // Proceed to assets step
    await page.click('button:has-text(\"Next →\")');
    
    // Asset schema configuration
    await expect(page.getByText('Asset Schema Configuration')).toBeVisible();
    await page.check('input[type=\"checkbox\"][value=\"level_achievement\"]');
    await page.check('input[type=\"checkbox\"][value=\"boss_defeat\"]');
    
    // Proceed to review
    await page.click('button:has-text(\"Next →\")');
    
    // Review and submit
    await expect(page.getByText('Review & Submit')).toBeVisible();
    await expect(page.getByText('Test Cosmic Game')).toBeVisible();
    await expect(page.getByText('RPG')).toBeVisible();
    
    // Submit registration
    await page.click('button:has-text(\"Submit Registration\")');
    
    // Should show success page
    await page.waitForSelector('h1:has-text(\"Game Registered Successfully!\")', { timeout: 10000 });
    await expect(page.getByText('Game Registered Successfully!')).toBeVisible();
    await expect(page.getByText('Welcome to the Project Chimera ecosystem!')).toBeVisible();
    
    // Step 5: Return to dashboard and verify game appears
    await page.click('button:has-text(\"Return to Dashboard\")');
    await expect(page.getByText('Developer Dashboard')).toBeVisible();

    // Step 6: Test schema management
    await page.click('button:has-text(\"Manage Asset Schemas\")');
    
    // Should navigate to schema management
    await expect(page.getByText('Asset Schema Management')).toBeVisible();
    await expect(page.getByText('Create and manage data structures')).toBeVisible();
    
    // Create new schema
    await page.click('button:has-text(\"+ Create Schema\")');
    
    // Fill schema form
    await expect(page.getByText('Create New Schema')).toBeVisible();
    await page.fill('input[placeholder=\"e.g., Level Achievement\"]', 'Test Achievement Schema');
    await page.selectOption('select', 'achievement');
    await page.fill('textarea[placeholder*=\"Describe what this schema\"]', 'A test schema for validating the schema creation workflow');
    
    // Add fields
    await page.click('button:has-text(\"+ Add Field\")');
    await page.fill('input[placeholder=\"e.g., Level\"]', 'Player Level');
    await page.selectOption('select', 'number');
    await page.check('input[type=\"checkbox\"]'); // Required field
    
    // Add another field
    await page.click('button:has-text(\"+ Add Field\")');
    await page.fill('input[placeholder=\"e.g., Level\"]:nth-of-type(2)', 'Achievement Title');
    
    // Save schema
    await page.click('button:has-text(\"Create Schema\")');
    
    // Should return to schema list and show new schema
    await page.waitForSelector('h1:has-text(\"Asset Schema Management\")', { timeout: 10000 });
    await expect(page.getByText('Test Achievement Schema')).toBeVisible();

    // Step 7: Test profile management
    await page.goto('/dashboard/profile');
    
    // Should show profile page (if implemented) or navigate via menu
    // For now, test logout
    await page.click('button:has-text(\"Sign Out\")');
    
    // Should return to login
    await expect(page.getByText('Developer Access')).toBeVisible();
  });

  test('handles authentication errors gracefully', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Try with invalid wallet address
    await page.fill('input[placeholder*=\"cosmos1\"]', 'invalid-address');
    await page.click('button:has-text(\"Connect Wallet\")');
    
    // Should show error
    await expect(page.getByText('Please enter a valid wallet address')).toBeVisible();
    
    // Clear error by entering valid address
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    
    // Should proceed to signature step
    await expect(page.getByText('Sign the Message')).toBeVisible();
  });

  test('persists authentication across page reloads', async ({ page }) => {
    // Complete authentication flow
    await page.goto('/dashboard');
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    
    // Wait for dashboard
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    // Reload page
    await page.reload();
    
    // Should still be authenticated
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
    
    // Navigate away and back
    await page.goto('/passport/test-address');
    await page.goto('/dashboard');
    
    // Should still be authenticated
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
  });

  test('validates form inputs in game registration', async ({ page }) => {
    // Login first
    await page.goto('/dashboard');
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    // Go to game registration
    await page.click('button:has-text(\"Register New Game\")');
    
    // Try to proceed without filling required fields
    await page.click('button:has-text(\"Next →\")');
    
    // Should show validation errors
    await expect(page.getByText('Game name is required')).toBeVisible();
    await expect(page.getByText('Description is required')).toBeVisible();
    await expect(page.getByText('Genre is required')).toBeVisible();
    
    // Fill minimal valid data
    await page.fill('input[placeholder=\"Enter your game name\"]', 'Test Game');
    await page.selectOption('select', 'action');
    await page.fill('textarea', 'This is a test game description that meets the minimum character requirement for validation.');
    await page.check('input[type=\"checkbox\"][value=\"web\"]');
    await page.fill('input[placeholder=\"https://yourgame.com\"]', 'https://testgame.com');
    
    // Should now be able to proceed
    await page.click('button:has-text(\"Next →\")');
    await expect(page.getByText('Technical Configuration')).toBeVisible();
  });

  test('validates schema builder inputs', async ({ page }) => {
    // Login and navigate to schema management
    await page.goto('/dashboard');
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    await page.click('button:has-text(\"Manage Asset Schemas\")');
    await page.click('button:has-text(\"+ Create Schema\")');
    
    // Try to save without required fields
    await page.click('button:has-text(\"Create Schema\")');
    
    // Button should be disabled
    await expect(page.locator('button:has-text(\"Create Schema\")[disabled]')).toBeVisible();
    
    // Fill required fields
    await page.fill('input[placeholder=\"e.g., Level Achievement\"]', 'Test Schema');
    await page.selectOption('select', 'achievement');
    await page.fill('textarea', 'Test description');
    
    // Still disabled without fields
    await expect(page.locator('button:has-text(\"Create Schema\")[disabled]')).toBeVisible();
    
    // Add a field
    await page.click('button:has-text(\"+ Add Field\")');
    await page.fill('input[placeholder=\"e.g., Level\"]', 'Test Field');
    
    // Should now be enabled
    await expect(page.locator('button:has-text(\"Create Schema\"):not([disabled])')).toBeVisible();
  });

  test('supports responsive design across viewports', async ({ page }) => {
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.goto('/dashboard');
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    // Check mobile layout
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
    await expect(page.getByText('Registered Games')).toBeVisible();
    
    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.reload();
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
    
    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.reload();
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
  });

  test('handles navigation between dashboard sections', async ({ page }) => {
    // Complete authentication
    await page.goto('/dashboard');
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    // Test navigation to game registration
    await page.click('button:has-text(\"Register New Game\")');
    await expect(page.url()).toContain('/dashboard/games/register');
    await expect(page.getByText('Register Your Game')).toBeVisible();
    
    // Test back navigation
    await page.goBack();
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
    
    // Test navigation to schema management
    await page.click('button:has-text(\"Manage Asset Schemas\")');
    await expect(page.url()).toContain('/dashboard/schemas');
    await expect(page.getByText('Asset Schema Management')).toBeVisible();
    
    // Test direct URL navigation
    await page.goto('/dashboard');
    await expect(page.getByText('Developer Dashboard')).toBeVisible();
  });

  test('preserves form data during multi-step workflows', async ({ page }) => {
    // Complete authentication and start game registration
    await page.goto('/dashboard');
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    await page.click('button:has-text(\"Register New Game\")');
    
    // Fill first step
    await page.fill('input[placeholder=\"Enter your game name\"]', 'Persistent Game');
    await page.selectOption('select', 'rpg');
    await page.fill('textarea', 'This game data should persist across navigation steps.');
    await page.check('input[type=\"checkbox\"][value=\"web\"]');
    await page.fill('input[placeholder=\"https://yourgame.com\"]', 'https://persistentgame.com');
    
    // Go to next step
    await page.click('button:has-text(\"Next →\")');
    
    // Fill second step
    await page.fill('input[placeholder=\"cosmos1abc123...\"]', 'cosmos1persistent123');
    
    // Go back to first step
    await page.click('button:has-text(\"← Previous\")');
    
    // Verify data is still there
    await expect(page.locator('input[placeholder=\"Enter your game name\"]')).toHaveValue('Persistent Game');
    await expect(page.locator('textarea')).toHaveValue('This game data should persist across navigation steps.');
    
    // Go forward again
    await page.click('button:has-text(\"Next →\")');
    
    // Verify technical data is still there
    await expect(page.locator('input[placeholder=\"cosmos1abc123...\"]')).toHaveValue('cosmos1persistent123');
  });
});

// Utility test for checking accessibility
test.describe('Developer Dashboard Accessibility', () => {
  const mockWalletAddress = 'cosmos1abc123def456ghi789jkl012mno345pqr678stu';

  test('meets accessibility standards', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Check login form accessibility
    const walletInput = page.locator('input[placeholder*=\"cosmos1\"]');
    await expect(walletInput).toBeVisible();
    
    // Check for proper labeling
    const label = page.locator('label:has-text(\"Wallet Address\")');
    await expect(label).toBeVisible();
    
    // Test keyboard navigation
    await page.keyboard.press('Tab');
    await expect(walletInput).toBeFocused();
    
    // Complete auth and test dashboard accessibility
    await page.fill('input[placeholder*=\"cosmos1\"]', mockWalletAddress);
    await page.click('button:has-text(\"Connect Wallet\")');
    await page.click('button:has-text(\"Sign Message\")');
    await page.waitForSelector('h1:has-text(\"Developer Dashboard\")', { timeout: 10000 });
    
    // Check heading hierarchy
    const h1 = page.locator('h1');
    await expect(h1).toHaveText('Developer Dashboard');
    
    // Check button accessibility
    const registerButton = page.locator('button:has-text(\"Register New Game\")');
    await expect(registerButton).toBeVisible();
    await expect(registerButton).toBeEnabled();
    
    // Test focus management
    await page.keyboard.press('Tab');
    // First focusable element should receive focus
  });
});"