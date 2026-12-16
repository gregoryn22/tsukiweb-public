import { memo, useEffect, useState } from "react"
import { useObserved } from "@tsukiweb/common/utils/Observer"
import { isImage } from "@tsukiweb/common/utils/images"
import { splitFirst } from "@tsukiweb/common/utils/utils"
import { ViewRatio } from "@tsukiweb/common/constants"
import { ScriptPlayer } from "engine/ScriptPlayer"
import { settings } from "engine/settings"
import { imageSrc } from "translation/assets"

/**
 * Url of the image shown by a background command, or undefined for plain
 * colors (black screens, flashes), so the bars stay dark instead of flashing.
 */
function backgroundUrl(bg: string | undefined): string | undefined {
	if (!bg) return undefined
	let [image] = splitFirst(bg, '$')
	image = image.replaceAll('"', '')
	if (!image || !isImage(image)) return undefined
	try {
		return imageSrc(image)
	} catch {
		return undefined
	}
}

type Props = {
	script: ScriptPlayer
}

/**
 * Fills the bars around a fixed-ratio (4:3 or 16:9) game window with a
 * blurred, darkened copy of the current background, so the whole screen
 * feels part of the scene. The scene itself is not modified.
 */
const AmbientFillLayer = ({ script }: Props) => {
	const [ratio] = useObserved(settings, 'fixedRatio')
	const [enabled] = useObserved(settings, 'ambientFill')
	const [bg] = useObserved(script.graphics, 'bg')
	const url = backgroundUrl(bg)
	// keep the previous image under the new one to cross-fade between them
	const [images, setImages] = useState<{prev?: string, curr?: string}>({curr: url})

	useEffect(() => {
		setImages(({curr}) => curr == url ? {prev: undefined, curr} : {prev: curr, curr: url})
	}, [url])

	if (!enabled || ratio == ViewRatio.unconstrained)
		return null

	return (
		<div className="ambient-fill" aria-hidden>
			{images.prev && <img key={images.prev} src={images.prev} alt="" draggable={false} />}
			{images.curr && <img key={images.curr} src={images.curr} alt="" draggable={false} className="fade-in" />}
		</div>
	)
}

export default memo(AmbientFillLayer)
