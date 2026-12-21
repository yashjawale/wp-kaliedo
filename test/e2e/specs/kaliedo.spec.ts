/**
 * @file End-to-end tests for the Kaliedo block in the block editor.
 */

/**
 * External dependencies
 */
import { expect, test } from '@wordpress/e2e-test-utils-playwright';

test.describe( 'Kaliedo block', () => {
	test.beforeEach( async ( { admin } ) => {
		await admin.createNewPost();
	} );

	test( 'can be inserted as a pattern, so it needs no image', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );

		const blocks = await editor.getBlocks();

		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ].name ).toBe( 'wp-kaliedo/kaliedo' );
		await expect(
			editor.canvas.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toBeVisible();
		await expect(
			editor.canvas.getByText( 'Choose an image' )
		).toBeHidden();
		await expect(
			page.getByRole( 'button', { name: 'Upload' } )
		).toBeHidden();

		// Defaults are not written to the block comment, so it has no attributes.
		expect( await editor.getEditedPostContent() ).toContain(
			'<!-- wp:wp-kaliedo/kaliedo -->'
		);
	} );

	test( 'saves the chosen pattern', async ( { editor, page } ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'ripples' );

		const [ block ] = await editor.getBlocks();

		expect( block.attributes.backdrop ).toBe( 'ripples' );
		expect( await editor.getEditedPostContent() ).toContain(
			'"backdrop":"ripples"'
		);
	} );

	test( 'asks for an image when the source is changed to image', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'image' );

		await expect(
			editor.canvas.getByText( 'Choose an image' )
		).toBeVisible();

		// The source stays in the sidebar, so a pattern can be chosen without an image.
		await page
			.getByRole( 'combobox', { name: 'Made from' } )
			.selectOption( 'dots' );

		const [ block ] = await editor.getBlocks();

		expect( block.attributes.backdrop ).toBe( 'dots' );
	} );

	test( 'applies a duotone to the picture only', async ( { editor } ) => {
		await editor.insertBlock( {
			name: 'wp-kaliedo/kaliedo',
			attributes: {
				ripple: true,
				style: {
					color: { duotone: 'var:preset|duotone|purple-yellow' },
				},
			},
		} );

		const visual = editor.canvas.locator(
			'.wp-block-wp-kaliedo-kaliedo__visual'
		);

		await expect( visual ).toBeVisible();
		// The filter is on the wrapper, so the ripple filter of the background stays.
		await expect( visual ).toHaveCSS( 'filter', /wp-duotone/ );
		await expect(
			visual.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toHaveCSS( 'filter', /wp-kaliedo-ripple/ );
	} );

	test( 'changes the stripes with their controls', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'wp-kaliedo/kaliedo',
			attributes: { pattern: 'vertical' },
		} );
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'spinbutton', { name: 'Stripe offset' } )
			.fill( '40' );

		// The background goes one way and the copy on it twice as far back.
		await expect(
			editor.canvas.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toHaveCSS( 'translate', '0px -20px' );
		await expect(
			editor.canvas.locator( '.wp-block-wp-kaliedo-kaliedo__mirror' )
		).toHaveCSS( 'translate', '0px 40px' );
		expect( await editor.getEditedPostContent() ).toContain(
			'--kaliedo-stripe-offset:40px'
		);

		await page
			.getByRole( 'spinbutton', { name: 'Gap between stripes' } )
			.fill( '8' );

		// The gaps are cut out, and the dark background behind them is gone.
		await expect(
			editor.canvas.locator( '.wp-block-wp-kaliedo-kaliedo__background' )
		).toHaveCSS( 'mask-image', /gradient/ );
		await expect(
			editor.canvas.locator( '.wp-block-wp-kaliedo-kaliedo' )
		).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );

		await page
			.getByRole( 'spinbutton', { name: 'Stripe shadow' } )
			.fill( '0.5' );

		const shadow = editor.canvas.locator(
			'.wp-block-wp-kaliedo-kaliedo__shadow'
		);

		await expect( shadow ).toHaveCSS( 'background-image', /gradient/ );

		await page
			.getByRole( 'combobox', { name: 'Shadow style' } )
			.selectOption( 'every' );

		await expect( shadow ).toHaveClass( /__shadow--every/ );

		await page
			.getByRole( 'spinbutton', { name: 'Number of stripes' } )
			.fill( '20' );

		// Twenty stripes are 5% wide each, shadows too.
		await expect( shadow ).toHaveCSS( 'background-image', /5%/ );
		expect( await editor.getEditedPostContent() ).toContain(
			'--kaliedo-stripe-size:5%'
		);

		await page
			.getByRole( 'checkbox', { name: 'Fit whole stripes' } )
			.check();

		// The first stripe starts at the edge of the block: the background reaches 16px
		// past it, and half of the 8px gap falls outside too.
		await expect( shadow ).toHaveCSS( 'background-image', /calc\(12px/ );
		expect( await editor.getEditedPostContent() ).toContain(
			'--kaliedo-stripe-count:20'
		);
	} );

	// WordPress ignores a block support under a key it does not know, so check that the
	// controls are really there.
	test( 'has border, radius and font family controls', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );
		await editor.openDocumentSettingsSidebar();
		await page.getByRole( 'tab', { name: 'Styles' } ).click();

		await page.getByRole( 'button', { name: 'Borders options' } ).click();

		await expect(
			page.getByRole( 'menuitemcheckbox', { name: /Border/ } )
		).toBeVisible();
		await expect(
			page.getByRole( 'menuitemcheckbox', { name: /Radius/ } )
		).toBeVisible();

		await page.keyboard.press( 'Escape' );
		await page
			.getByRole( 'button', { name: 'Typography options' } )
			.click();

		await expect(
			page.getByRole( 'menuitemcheckbox', { name: /^Font,/ } )
		).toBeVisible();
	} );
	test( 'has no glass until it is turned on', async ( { editor, page } ) => {
		await editor.insertBlock( { name: 'wp-kaliedo/kaliedo' } );
		await editor.openDocumentSettingsSidebar();

		const background = editor.canvas.locator(
			'.wp-block-wp-kaliedo-kaliedo__background'
		);

		await expect( background ).toHaveCSS( 'filter', 'none' );

		await page.getByRole( 'button', { name: 'Glass effect' } ).click();
		await page
			.getByRole( 'checkbox', { name: 'Glass', exact: true } )
			.check();

		await expect( background ).toHaveCSS(
			'filter',
			/#wp-kaliedo-ripple"?\)/
		);

		await page.getByRole( 'spinbutton', { name: 'Frost' } ).fill( '3' );

		await expect( background ).toHaveCSS(
			'filter',
			/wp-kaliedo-ripple-rippled-8-7-1-3-1/
		);
		await expect(
			editor.canvas.locator( '#wp-kaliedo-ripple-rippled-8-7-1-3-1' )
		).toBeAttached();

		// A style sets the sliders.
		await page
			.getByRole( 'combobox', { name: 'Glass style' } )
			.selectOption( 'streaked' );

		await expect(
			page.getByRole( 'spinbutton', { name: 'Frost' } )
		).toHaveValue( '0' );
		await expect(
			page.getByRole( 'spinbutton', { name: 'Distortion' } )
		).toHaveValue( '14' );
	} );
} );
