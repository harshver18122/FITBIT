import React, { useEffect, useState } from 'react';
import { FitmindState } from '../store/useFitmindStore';
import { SessionCard } from './SessionCard';

interface SocialViewProps {
  state: FitmindState;
  initialSubView?: string;
  onToggleKudos: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
  onToggleShare: (id: string) => void;
  onToggleJoinChallenge: (id: string) => void;
  onToggleJoinClub: (id: string) => void;
  onCreateClub: (name: string, city: string) => void;
  onToggleFollowAthlete: (id: string) => void;
}

export const SocialView: React.FC<SocialViewProps> = ({
  state,
  initialSubView,
  onToggleKudos,
  onAddComment,
  onToggleShare,
  onToggleJoinChallenge,
  onToggleJoinClub,
  onCreateClub,
  onToggleFollowAthlete,
}) => {
  const [subTab, setSubTab] = useState<'feed' | 'challenges' | 'clubs'>(
    initialSubView === 'challenges' ? 'challenges' : 'feed'
  );
  const [clubName, setClubName] = useState('');
  const [clubCity, setClubCity] = useState('');

  useEffect(() => {
    if (initialSubView === 'challenges') setSubTab('challenges');
    else if (initialSubView === 'feed') setSubTab('feed');
  }, [initialSubView]);

  const followingCount = state.athletes.filter((a) => a.isFollowing).length;
  const followersCount = 0;
  const earnedBadges = state.challenges.filter((c) => c.currentValue >= c.targetValue);

  const myDistanceKm = Number(
    state.sessions.reduce((sum, s) => sum + s.distanceKm, 0).toFixed(1)
  );
  const leaderboard = [
    ...state.athletes.map((a) => ({
      name: a.name,
      km: a.weeklyKm,
      segment: a.focus,
      isMe: false,
    })),
    ...(myDistanceKm > 0
      ? [
          {
            name: 'You',
            km: myDistanceKm,
            segment: state.sessions[0]?.avgPace || '—',
            isMe: true,
          },
        ]
      : []),
  ].sort((a, b) => b.km - a.km);

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Sub-navigation covering Categories C & D */}
      <div className="flex items-center gap-gutter-xs">
        {[
          { id: 'feed', label: 'Activity Feed' },
          { id: 'challenges', label: 'Challenges & Rank' },
          { id: 'clubs', label: 'Clubs & Athletes' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as typeof subTab)}
            className={`flex-1 min-h-[38px] px-gutter-sm rounded-full text-label-sm transition-colors duration-state-change ${
              subTab === tab.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Athlete Profile Header Card */}
      <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary text-on-primary font-headline text-title-md">
            F
          </span>
          <div>
            <h2 className="font-headline text-title-md text-on-surface">Athlete Profile · India</h2>
            <span className="text-label-sm text-on-surface-variant">
              {followersCount} Followers · {followingCount} Following
            </span>
          </div>
        </div>
        <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary font-mono text-mono-sm tabular-nums">
          {state.sessions.length} Logs
        </span>
      </article>

      {subTab === 'feed' && (
        <section className="flex flex-col gap-gutter-md">
          <h3 className="font-headline text-headline-md text-on-surface">
            Activity Feed · Kudos &amp; Comments
          </h3>
          {state.sessions.length === 0 ? (
            <p className="text-body-md text-on-surface-variant">
              Your activity feed is empty. Record a session in the Tracker tab to share it here.
            </p>
          ) : (
            state.sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                showSocialActions
                onToggleKudos={onToggleKudos}
                onAddComment={onAddComment}
                onToggleShare={onToggleShare}
              />
            ))
          )}
        </section>
      )}

      {subTab === 'challenges' && (
        /* Category D: Challenges and Competition (9 Modules) */
        <section className="flex flex-col gap-gutter-md">
          <h3 className="font-headline text-headline-md text-on-surface">
            Monthly, Distance, Time &amp; Elevation Challenges
          </h3>
          {state.challenges.map((ch) => {
            const pct = Math.min(100, Math.round((ch.currentValue / ch.targetValue) * 100));
            return (
              <article
                key={ch.id}
                className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <span className="text-label-sm text-secondary">{ch.type} Challenge</span>
                    <h4 className="font-headline text-title-md text-on-surface">{ch.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleJoinChallenge(ch.id)}
                    className={`px-gutter-md py-gutter-xs rounded-full text-label-sm ${
                      ch.joined
                        ? 'bg-primary-container border border-primary text-on-primary-container'
                        : 'bg-primary text-on-primary'
                    }`}
                  >
                    {ch.joined ? 'Joined' : 'Join'}
                  </button>
                </div>

                <div className="flex items-center justify-between text-label-sm">
                  <span className="font-mono text-primary tabular-nums">
                    {ch.currentValue} / {ch.targetValue} {ch.unit}
                  </span>
                  <span className="text-on-surface-variant">{ch.participants} athletes</span>
                </div>

                <div className="h-2 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-secondary transition-all duration-surface-enter"
                  />
                </div>
              </article>
            );
          })}

          {/* Leaderboards & Segment Leaderboards */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-sm">
            <header className="flex items-center justify-between">
              <h3 className="font-headline text-title-md text-on-surface">
                Leaderboards &amp; Segment Rank
              </h3>
              <span className="text-label-sm text-primary">Logged Distance</span>
            </header>
            {leaderboard.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">
                No leaderboard entries yet. Record activities to appear here.
              </p>
            ) : (
              leaderboard.map((row, index) => (
                <div
                  key={row.name}
                  className={`p-gutter-sm rounded-md border flex items-center justify-between ${
                    row.isMe
                      ? 'bg-primary-container/40 border-primary'
                      : 'bg-surface-container border-outline-variant'
                  }`}
                >
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-secondary w-5">#{index + 1}</span>
                    <span className="text-label-sm text-on-surface">{row.name}</span>
                  </div>
                  <span className="font-mono text-mono-sm text-primary tabular-nums">
                    {row.km} km · {row.segment}
                  </span>
                </div>
              ))
            )}
          </article>

          {/* Virtual Achievements & Challenge Badges */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-title-md text-on-surface">
              Virtual Achievements &amp; Challenge Badges
            </h3>
            {earnedBadges.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">
                Complete a challenge to earn your first badge.
              </p>
            ) : (
              <div className="flex flex-wrap gap-gutter-xs">
                {earnedBadges.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-secondary-container border border-secondary text-label-sm text-on-secondary-container"
                  >
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                      military_tech
                    </span>
                    {b.badgeName}
                  </span>
                ))}
              </div>
            )}
          </article>
        </section>
      )}

      {subTab === 'clubs' && (
        /* Clubs, Group Challenges & Athlete Discovery */
        <section className="flex flex-col gap-gutter-md">
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-title-md text-on-surface">Club Creation</h3>
            <form
              className="flex flex-col gap-gutter-sm"
              onSubmit={(e) => {
                e.preventDefault();
                onCreateClub(clubName, clubCity);
                setClubName('');
                setClubCity('');
              }}
            >
              <div className="grid grid-cols-2 gap-gutter-sm">
                <input
                  type="text"
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Club name..."
                  className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={clubCity}
                  onChange={(e) => setClubCity(e.target.value)}
                  placeholder="City (e.g. Pune)"
                  className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-full bg-primary text-on-primary text-label-sm"
              >
                Create Club
              </button>
            </form>
          </article>

          <h3 className="font-headline text-headline-md text-on-surface">
            Club Membership &amp; Group Challenges
          </h3>
          {state.clubs.map((cl) => (
            <article
              key={cl.id}
              className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-sm"
            >
              <div>
                <p className="text-label-lg text-on-surface">{cl.name}</p>
                <span className="text-label-sm text-on-surface-variant">
                  {cl.city} · {cl.members} members · {cl.weeklyKm} km/wk
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleJoinClub(cl.id)}
                className={`px-gutter-md py-gutter-xs rounded-full text-label-sm ${
                  cl.joined
                    ? 'bg-primary-container border border-primary text-on-primary-container'
                    : 'bg-surface-container border border-outline-variant text-on-surface'
                }`}
              >
                {cl.joined ? 'Joined' : 'Join Club'}
              </button>
            </article>
          ))}

          <h3 className="font-headline text-headline-md text-on-surface">Athlete Discovery</h3>
          {state.athletes.map((ath) => (
            <article
              key={ath.id}
              className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-sm"
            >
              <div>
                <p className="text-label-lg text-on-surface">
                  {ath.name}{' '}
                  <span className="text-label-sm text-on-surface-variant">{ath.handle}</span>
                </p>
                <span className="text-label-sm text-on-surface-variant">
                  {ath.city} · {ath.focus} · {ath.weeklyKm} km/wk
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleFollowAthlete(ath.id)}
                className={`px-gutter-md py-gutter-xs rounded-full text-label-sm ${
                  ath.isFollowing
                    ? 'bg-surface-container border border-outline-variant text-on-surface-variant'
                    : 'bg-primary text-on-primary'
                }`}
              >
                {ath.isFollowing ? 'Following' : 'Follow'}
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};
