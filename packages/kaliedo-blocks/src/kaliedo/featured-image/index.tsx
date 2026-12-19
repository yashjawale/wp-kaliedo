/**
 * @file Adds a "Create with Kaliedo" button to the Featured image panel of the post editor.
 */

/**
 * WordPress dependencies
 */
import { store as blockEditorStore } from '@wordpress/block-editor';
import { Button, Notice } from '@wordpress/components';
import { createHigherOrderComponent } from '@wordpress/compose';
import { useDispatch, useSelect } from '@wordpress/data';
import { useState } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { DEFAULT_ATTRIBUTES } from '../lib/defaults';
import { cannotRender } from '../render/capture';
import type { MediaUpload } from '../render/upload';
import FeaturedImageDialog from './dialog';
import { ATTRIBUTES_META_KEY, parseLook } from './look';

/**
 * What the button needs to know about the post.
 */
type PostState = {
	mediaUpload?: MediaUpload;
	/** ID of the featured image, or 0. */
	featuredId: number;
	/** The settings stored with the featured image, if it was made here. */
	look?: string;
};

/**
 * Renders the button, and the dialog it opens.
 *
 * The editor and core data stores are used by name, as their packages are not
 * dependencies of this one: the script that adds this to the editor only runs there.
 *
 * @return The button, or nothing for users who cannot upload files.
 */
function CreateButton() {
	const [ isOpen, setIsOpen ] = useState( false );
	const { mediaUpload, featuredId, look }: PostState = useSelect(
		( select ) => {
			const editor = select( 'core/editor' ) as unknown as {
				getEditedPostAttribute: ( name: string ) => number | undefined;
			};
			const core = select( 'core' ) as unknown as {
				getEntityRecord: (
					kind: string,
					name: string,
					id: number
				) => { meta?: Record< string, string > } | undefined;
			};
			const id = editor.getEditedPostAttribute( 'featured_media' ) ?? 0;

			return {
				mediaUpload: (
					select( blockEditorStore ) as unknown as {
						getSettings: () => { mediaUpload?: MediaUpload };
					}
				 ).getSettings().mediaUpload,
				featuredId: id,
				look: id
					? core.getEntityRecord( 'postType', 'attachment', id )
							?.meta?.[ ATTRIBUTES_META_KEY ]
					: undefined,
			};
		},
		[]
	);
	const { editPost } = useDispatch( 'core/editor' ) as unknown as {
		editPost: ( edits: { featured_media: number } ) => void;
	};

	if ( ! mediaUpload ) {
		return null;
	}

	const settings = parseLook( look );

	return (
		<>
			{ cannotRender() ? (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Safari cannot make Kaliedo images. Use another browser, such as Chrome or Firefox.',
						'wp-kaliedo'
					) }
				</Notice>
			) : (
				// A little room under the panel's own button.
				<div style={ { marginTop: 8 } }>
					<Button
						variant="link"
						onClick={ () => setIsOpen( true ) }
						aria-haspopup="dialog"
					>
						{ settings && featuredId
							? __( 'Edit Kaliedo image', 'wp-kaliedo' )
							: __( 'Create with Kaliedo', 'wp-kaliedo' ) }
					</Button>
				</div>
			) }
			{ isOpen && (
				<FeaturedImageDialog
					initial={ settings ?? DEFAULT_ATTRIBUTES }
					mediaUpload={ mediaUpload }
					onCreate={ ( media ) => {
						editPost( { featured_media: media.id! } );
						setIsOpen( false );
					} }
					onClose={ () => setIsOpen( false ) }
				/>
			) }
		</>
	);
}

// The Featured image panel can be extended by wrapping it. This adds the button under it.
addFilter(
	'editor.PostFeaturedImage',
	'wp-kaliedo/featured-image',
	createHigherOrderComponent(
		( PostFeaturedImage ) => ( props ) => (
			<>
				<PostFeaturedImage { ...props } />
				<CreateButton />
			</>
		),
		'WithKaliedoFeaturedImage'
	)
);
