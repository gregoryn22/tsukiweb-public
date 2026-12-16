import '@features/music-room/styles/music-room.scss'
import classNames from 'classnames'
import { MdPause, MdPlayArrow, MdRepeat, MdRepeatOne, MdSkipNext, MdSkipPrevious, MdStar } from 'react-icons/md'
import { TabsBar } from '@tsukiweb/common/ui-core'
import { useQueryParam } from '@tsukiweb/common/hooks'
import { audio } from 'engine/audio'
import { settings } from 'engine/settings'
import { TrackSourceId, useStrings } from 'translation/lang'
import { SCREEN } from 'app/utils/display'
import { useScreenAutoNavigate } from 'app/hooks'
import { useMusicPlayer } from 'features/music-room/hooks'
import { formatTime, titleTrackNumber, trackTitle, TRACK_NUMBERS } from 'features/music-room/utils/player'

const SOURCES: TrackSourceId[] = ["original", "everafter", "tsukibako"]

const MusicRoomScreen = () => {
	useScreenAutoNavigate(SCREEN.MUSIC)
	const strings = useStrings()
	const [source, setSource] = useQueryParam<TrackSourceId>("src", settings.trackSource)
	const player = useMusicPlayer()
	const titleTrack = titleTrackNumber()
	const m = strings.music

	const sourceName = (id: TrackSourceId) => strings.config["track-sources"][id]
	const trackNumber = (n: number) => n.toString().padStart(2, '0')
	const trackName = (src: TrackSourceId, n: number) =>
		trackTitle(src, n)?.[1] ?? m.track.replace('%0', trackNumber(n))
	const trackSubtitle = (src: TrackSourceId, n: number) => {
		const title = trackTitle(src, n)
		return title && title[0] != title[1] ? title[0] : undefined
	}

	const tabs = SOURCES.map(id => ({ label: sourceName(id), value: id, audio }))

	const { current } = player
	const isCurrent = (n: number) => current?.source == source && current.track == n

	const RepeatIcon = player.repeat == "one" ? MdRepeatOne : MdRepeat
	const repeatLabel = m[`repeat-${player.repeat}`]

	return (
		<div id="music-room">
			<TabsBar tabs={tabs} selected={source} setSelected={setSource} />

			<section>
				<ol className="track-list">
					{TRACK_NUMBERS.map(n => {
						const active = isCurrent(n)
						return (
							<li key={n}>
								<button
									className={classNames("track", { active, playing: active && player.playing })}
									onClick={() => active ? player.toggle() : player.load({ source, track: n })}
									aria-current={active ? "true" : undefined}
									nav-auto={1}
								>
									<span className="track-icon" aria-hidden>
										{active && player.playing ? <MdPause /> : <MdPlayArrow />}
									</span>
									<span className="track-num">{trackNumber(n)}</span>
									<span className="track-name">
										{trackName(source, n)}
										{trackSubtitle(source, n) && <small lang="ja">{trackSubtitle(source, n)}</small>}
									</span>
									{n == titleTrack &&
										<span className="track-badge" title={m["title-theme"]}>
											<MdStar aria-hidden /> {m["title-theme"]}
										</span>
									}
									{active && player.playing && <span className="eq" aria-hidden><i /><i /><i /></span>}
								</button>
							</li>
						)
					})}
				</ol>
			</section>

			<div className={classNames("player", { idle: !current })}>
				<div className="now-playing">
					{current ? <>
						<span className="np-track">{trackName(current.source, current.track)}</span>
						<span className="np-source">
							{sourceName(current.source)} · {m.track.replace('%0', trackNumber(current.track))}
						</span>
					</> : <span className="np-hint">{m.hint}</span>}
					{player.error && <span className="np-error">{m.error}</span>}
				</div>

				<div className="controls">
					<button onClick={player.prev} disabled={!current} aria-label={m.previous} title={m.previous}>
						<MdSkipPrevious />
					</button>
					<button className="play" onClick={player.toggle} disabled={!current}
						aria-label={player.playing ? m.pause : m.play}
						title={player.playing ? m.pause : m.play}>
						{player.playing ? <MdPause /> : <MdPlayArrow />}
					</button>
					<button onClick={player.next} disabled={!current} aria-label={m.next} title={m.next}>
						<MdSkipNext />
					</button>
					<button className={classNames("repeat", { off: player.repeat == "off" })}
						onClick={player.cycleRepeat} aria-label={repeatLabel} title={repeatLabel}>
						<RepeatIcon />
					</button>
				</div>

				<div className="seek">
					<span className="time">{formatTime(player.time)}</span>
					<input type="range" min={0} step={0.1}
						max={Number.isFinite(player.duration) ? player.duration : 0}
						value={Math.min(player.time, Number.isFinite(player.duration) ? player.duration : 0)}
						disabled={!current || !Number.isFinite(player.duration)}
						onChange={e => player.seek(parseFloat(e.target.value))}
						aria-label={m.seek} />
					<span className="time">{formatTime(player.duration)}</span>
				</div>
			</div>
		</div>
	)
}

export default MusicRoomScreen
