import { test, expect, Page } from '@playwright/test';

test.describe('Player Passport Page', () => {
  const mockAddress = '0x742d35Cc6634C0532925a3b8D847B3';

  test.beforeEach(async ({ page }) => {
    // Navigate to passport page
    await page.goto(`/passport/${mockAddress}`);
  });

  test('displays loading state initially', async ({ page }) => {
    // Check for loading indicator
    await expect(page.getByText('Loading Passport...')).toBeVisible();
    await expect(page.getByText('Fetching achievements from the cosmos')).toBeVisible();
  });

  test('displays passport data after loading', async ({ page }) => {
    // Wait for loading to complete
    await page.waitForSelector('[data-testid="passport-header"]', { timeout: 10000 });

    // Check header information
    await expect(page.getByText('Cosmic Passport')).toBeVisible();
    await expect(page.getByText(mockAddress)).toBeVisible();

    // Check stats cards
    await expect(page.getByText('Total Achievements')).toBeVisible();
    await expect(page.getByText('Games Played')).toBeVisible();
    await expect(page.getByText('Legendary')).toBeVisible();
    await expect(page.getByText('Rare+ Rate')).toBeVisible();
  });

  test('renders constellation visualization', async ({ page }) => {
    await page.waitForSelector('[data-testid="constellation-viewport"]', { timeout: 10000 });

    // Check constellation container
    await expect(page.locator('[data-testid="constellation-viewport"]')).toBeVisible();
    await expect(page.getByText('Achievement Constellation')).toBeVisible();
    await expect(page.getByText('Your achievements mapped as a cosmic constellation')).toBeVisible();
  });

  test('displays achievement cards with filtering', async ({ page }) => {
    await page.waitForSelector('[data-testid="achievement-card"]', { timeout: 10000 });

    // Check achievement cards are present
    const achievementCards = page.locator('[data-testid="achievement-card"]');
    await expect(achievementCards.first()).toBeVisible();

    // Test search functionality
    await page.fill('input[placeholder*="Search achievements"]', 'Stellar');
    await page.waitForTimeout(500); // Debounce delay
    
    // Should filter to only show Stellar achievements
    await expect(page.getByText('Stellar Commander')).toBeVisible();

    // Clear search
    await page.fill('input[placeholder*="Search achievements"]', '');
    await page.waitForTimeout(500);

    // Test category filtering
    await page.click('button:has-text("combat")');
    await page.waitForTimeout(500);
    
    // Should show only combat achievements
    await expect(page.getByText('Serpent Slayer')).toBeVisible();
  });

  test('opens achievement detail modal on card click', async ({ page }) => {
    await page.waitForSelector('[data-testid="achievement-card"]', { timeout: 10000 });

    // Click on first achievement card
    await page.locator('[data-testid="achievement-card"]').first().click();

    // Check modal appears
    await expect(page.locator('[data-testid="achievement-modal"]')).toBeVisible();
    
    // Check modal content
    await expect(page.getByRole('button', { name: /share/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /view on explorer/i })).toBeVisible();

    // Close modal
    await page.getByRole('button', { name: '✕' }).click();
    await expect(page.locator('[data-testid="achievement-modal"]')).not.toBeVisible();
  });

  test('opens achievement detail modal from constellation click', async ({ page }) => {
    await page.waitForSelector('[data-testid="constellation-viewport"]', { timeout: 10000 });

    // Click on a star in the constellation
    await page.locator('[data-testid="constellation-star"]').first().click();

    // Check modal appears
    await expect(page.locator('[data-testid="achievement-modal"]')).toBeVisible();
  });

  test('handles sharing functionality', async ({ page }) => {
    await page.waitForSelector('[data-testid="achievement-card"]', { timeout: 10000 });

    // Open achievement modal
    await page.locator('[data-testid="achievement-card"]').first().click();
    await expect(page.locator('[data-testid="achievement-modal"]')).toBeVisible();

    // Mock clipboard API
    await page.evaluate(() => {
      Object.assign(navigator, {
        clipboard: {
          writeText: async (text: string) => {
            (window as any).clipboardText = text;
          }
        }
      });
    });

    // Click share button
    await page.getByRole('button', { name: /share/i }).click();

    // Verify clipboard was called
    const clipboardText = await page.evaluate(() => (window as any).clipboardText);
    expect(clipboardText).toContain('Project Chimera');
    expect(clipboardText).toContain(mockAddress);
  });

  test('handles external explorer link', async ({ page }) => {
    await page.waitForSelector('[data-testid="achievement-card"]', { timeout: 10000 });

    // Open achievement modal
    await page.locator('[data-testid="achievement-card"]').first().click();

    // Set up page listener for new tab
    const pagePromise = page.context().waitForEvent('page');
    
    // Click view on explorer button
    await page.getByRole('button', { name: /view on explorer/i }).click();
    
    // Verify new tab opens with correct URL
    const newPage = await pagePromise;
    await newPage.waitForLoadState();
    expect(newPage.url()).toContain('explorer.chimera.network');
  });

  test('shows error state for invalid address', async ({ page }) => {
    await page.goto('/passport/invalid-address');
    
    // Should show error message
    await expect(page.getByText('Passport Not Found')).toBeVisible();
    await expect(page.getByText('No passport found for this address')).toBeVisible();
    
    // Should have retry button
    await expect(page.getByRole('button', { name: /try again/i })).toBeVisible();
  });

  test('has proper responsive design', async ({ page }) => {
    await page.waitForSelector('[data-testid="passport-header"]', { timeout: 10000 });

    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    // Check responsive elements are visible
    await expect(page.getByText('Cosmic Passport')).toBeVisible();
    await expect(page.locator('[data-testid="stats-grid"]')).toBeVisible();

    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);

    // Check layout adapts
    await expect(page.getByText('Achievement Constellation')).toBeVisible();

    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(500);

    // All elements should be visible
    await expect(page.locator('[data-testid="constellation-viewport"]')).toBeVisible();
    await expect(page.locator('[data-testid="achievement-grid"]')).toBeVisible();
  });

  test('maintains URL state during interactions', async ({ page }) => {
    await page.waitForSelector('[data-testid="achievement-card"]', { timeout: 10000 });

    // Test that URL doesn't change during interactions
    const initialUrl = page.url();
    
    // Interact with search
    await page.fill('input[placeholder*="Search achievements"]', 'test');
    expect(page.url()).toBe(initialUrl);
    
    // Interact with filters
    await page.click('button:has-text("combat")');
    expect(page.url()).toBe(initialUrl);
    
    // Open modal
    await page.locator('[data-testid="achievement-card"]').first().click();
    expect(page.url()).toBe(initialUrl);
  });

  test('displays proper accessibility attributes', async ({ page }) => {
    await page.waitForSelector('[data-testid="passport-header"]', { timeout: 10000 });

    // Check heading hierarchy
    const h1 = page.locator('h1');
    await expect(h1).toHaveText('Cosmic Passport');
    
    // Check button accessibility
    const shareButton = page.getByRole('button', { name: /share/i });
    if (await shareButton.isVisible()) {
      await expect(shareButton).toBeEnabled();
    }
    
    // Check input labels
    const searchInput = page.locator('input[placeholder*="Search achievements"]');
    await expect(searchInput).toBeVisible();
    
    // Check modal accessibility
    await page.locator('[data-testid="achievement-card"]').first().click();
    const modal = page.locator('[data-testid="achievement-modal"]');
    await expect(modal).toBeVisible();
    
    // Modal should be focusable
    await expect(modal).toBeFocused();
  });
});

// Utility functions for test helpers
test.describe('Passport Page Utilities', () => {
  test('generates proper meta tags', async ({ page }) => {
    const mockAddress = '0x742d35Cc6634C0532925a3b8D847B3';
    await page.goto(`/passport/${mockAddress}`);
    
    // Check Open Graph meta tags
    const ogTitle = page.locator('meta[property="og:title"]');
    await expect(ogTitle).toHaveAttribute('content', expect.stringContaining('Cosmic Passport'));
    
    const ogDescription = page.locator('meta[property="og:description"]');
    await expect(ogDescription).toHaveAttribute('content', expect.stringContaining('cosmic achievements'));
    
    // Check Twitter meta tags
    const twitterCard = page.locator('meta[name="twitter:card"]');
    await expect(twitterCard).toHaveAttribute('content', 'summary_large_image');
  });
});