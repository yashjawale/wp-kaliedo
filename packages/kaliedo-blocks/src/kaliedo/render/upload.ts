/**
 * @file Adds a rendered image to the Media Library.
 */

/**
 * An image in the Media Library.
 */
export type Media = { id?: number; url: string };

/**
 * The editor's upload function, as far as it is used here.
 */
export type MediaUpload = ( options: {
	additionalData: { meta: Record< string, boolean | string > };
	allowedTypes: string[];
	filesList: File[];
	onFileChange: ( media: Media[] ) => void;
	onError: ( error: Error ) => void;
} ) => void;

/**
 * Meta key that marks an image as rendered by this plugin, so that
 * includes/classes/rendered-images/class-cleanup.php may delete it once unused. Keep in
 * step with Rendered_Images::META_KEY.
 */
export const RENDER_META_KEY = '_wp_kaliedo_render';

/**
 * Adds a file to the Media Library, marked as a rendered image.
 *
 * @param mediaUpload The editor's upload function.
 * @param file        The file.
 * @param meta        More meta to store with the image.
 * @return The new image.
 */
export function uploadImage(
	mediaUpload: MediaUpload,
	file: File,
	meta: Record< string, string > = {}
) {
	return new Promise< Media >( ( resolve, reject ) => {
		mediaUpload( {
			additionalData: { meta: { [ RENDER_META_KEY ]: true, ...meta } },
			allowedTypes: [ 'image' ],
			filesList: [ file ],
			/**
			 * Waits for the stored image. A temporary blob: address comes first.
			 *
			 * @param media The uploaded files.
			 */
			onFileChange: ( media ) => {
				if (
					media[ 0 ]?.id &&
					! media[ 0 ].url.startsWith( 'blob:' )
				) {
					resolve( media[ 0 ] );
				}
			},
			onError: reject,
		} );
	} );
}
