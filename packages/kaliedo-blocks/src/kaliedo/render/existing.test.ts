/**
 * @file Unit tests for drawing the images that are missing from existing content.
 */

/**
 * External dependencies
 */
import { describe, expect, it, vi } from 'vitest';

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import { renderExistingImages, type ExistingDependencies } from './existing';

/**
 * Makes a block as the server lists it.
 *
 * @param mediaId Image of the block.
 * @param title   Post that has it.
 * @return The block.
 */
const missing = ( mediaId: number, title = 'A post' ) => ( {
	title,
	attributes: { backdrop: 'image', mediaId } as Attributes,
} );

/**
 * Makes the server calls and drawing, as mocks, with two pages of posts.
 *
 * @param overrides Mocks that replace the defaults.
 * @return The dependencies.
 */
function makeDeps( overrides: Partial< ExistingDependencies > = {} ) {
	const mocks = {
		getMissing: vi
			.fn()
			.mockResolvedValueOnce( {
				blocks: [ missing( 1 ), missing( 2 ) ],
				pages: 2,
			} )
			.mockResolvedValueOnce( { blocks: [ missing( 3 ) ], pages: 2 } ),
		getStatus: vi
			.fn()
			.mockResolvedValue( { enabled: true, rendered: false } ),
		render: vi.fn().mockResolvedValue( {} ),
		save: vi.fn().mockResolvedValue( undefined ),
	};

	// The mocks keep their type, so tests can read their calls.
	return { ...mocks, ...overrides } as typeof mocks;
}

describe( 'renderExistingImages', () => {
	it( 'goes through every page, and names the post of a block that fails', async () => {
		const deps = makeDeps( {
			render: vi
				.fn()
				.mockRejectedValueOnce( new Error( 'Tainted canvas' ) )
				.mockResolvedValue( {} ),
		} );
		const onProgress = vi.fn();

		const result = await renderExistingImages( deps, onProgress );

		expect( deps.getMissing.mock.calls ).toEqual( [ [ 1 ], [ 2 ] ] );
		expect( result ).toMatchObject( { page: 2, pages: 2, rendered: 2 } );
		expect( result.failures ).toEqual( [
			expect.stringMatching( /^A post: .*Tainted canvas/ ),
		] );
		expect( onProgress ).toHaveBeenLastCalledWith( result );
	} );
} );
