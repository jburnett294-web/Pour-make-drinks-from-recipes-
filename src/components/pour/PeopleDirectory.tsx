import { ProfileIcon } from "./ProfileIcons";
import { Search } from "lucide-react";
import { glassSkinById, profileThemeById } from "@/lib/shop";
import {
  friendActionFor,
  type PersonProfile,
  type Relationship,
} from "@/lib/social";

export function FriendButton({
  handle,
  relationship,
  busy,
  onAction,
  className,
}: {
  handle: string;
  relationship: Relationship;
  busy?: boolean;
  onAction: (handle: string) => void;
  className?: string;
}) {
  const meta = friendActionFor(handle, relationship);
  if (relationship === "self") {
    return <span className="friend-self">This is you</span>;
  }
  return (
    <button
      type="button"
      className={`friend-btn friend-btn-${relationship}${className ? ` ${className}` : ""}`}
      aria-label={meta.ariaLabel}
      aria-pressed={relationship === "friends"}
      title={relationship === "outgoing" ? "Tap to cancel the request" : meta.label}
      disabled={busy}
      onClick={() => onAction(handle)}
    >
      {busy ? "…" : meta.label}
    </button>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function PeopleDirectory({
  people,
  query,
  onQuery,
  friendsCount,
  incomingCount,
  guest,
  relationshipOf,
  onOpenProfile,
  onFriendAction,
  onDeclineFriend,
  friendBusy,
  friendError,
  loading,
}: {
  people: PersonProfile[];
  query: string;
  onQuery: (value: string) => void;
  friendsCount: number;
  incomingCount: number;
  guest: boolean;
  relationshipOf: (handle: string) => Relationship;
  onOpenProfile: (handle: string) => void;
  onFriendAction: (handle: string) => void;
  onDeclineFriend: (handle: string) => void;
  friendBusy: string | null;
  friendError: string | null;
  loading: boolean;
}) {
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? people.filter((person) =>
        `${person.name} ${person.handle} ${person.bio}`.toLowerCase().includes(needle),
      )
    : people;

  return (
    <section className="people-panel" aria-labelledby="people-title">
      <div className="shop-panel-head people-panel-head">
        <div>
          <h2 id="people-title">Friends</h2>
          <p>Find friends, open their profiles and manage your friend requests.</p>
        </div>
        <span className="people-summary">
          {friendsCount} {friendsCount === 1 ? "friend" : "friends"}
          {incomingCount > 0 ? ` · ${incomingCount} ${incomingCount === 1 ? "request" : "requests"}` : ""}
        </span>
      </div>

      <form
        className="recipe-search people-search"
        role="search"
        onSubmit={(event) => event.preventDefault()}
      >
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search friends"
          placeholder="Search friends by name or @handle"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
        {query ? (
          <button
            type="button"
            className="recipe-search-clear"
            aria-label="Clear the friends search"
            onClick={() => onQuery("")}
          >
            <CloseIcon />
          </button>
        ) : null}
      </form>

      {guest ? (
        <p className="people-note">
          You are browsing as a guest. Friends stay on this device. Sign in to send real friend requests.
        </p>
      ) : null}
      {friendError ? (
        <p className="people-error" role="alert">
          {friendError}
        </p>
      ) : null}

      {loading && people.length === 0 ? (
        <p className="people-empty">Looking for people…</p>
      ) : null}
      {!loading && matches.length === 0 ? (
        <p className="people-empty">
          {needle ? `No person matches “${query.trim()}”.` : "No other people are here yet. Share a drink to meet the community."}
        </p>
      ) : null}

      <div className="people-grid">
        {matches.map((person) => {
          const relationship = relationshipOf(person.handle);
          const theme = profileThemeById(person.theme);
          const skin = glassSkinById(person.glassSkin);
          const incoming = relationship === "incoming";
          return (
            <article
              key={person.handle}
              className={`people-card profile-theme-${person.theme}`}
              data-theme={person.theme}
              data-handle={person.handle}
            >
              <div className="people-card-banner">
                <span className={`people-card-avatar people-card-flair-${person.bartender.flair}`} data-flair={person.bartender.flair}>
                  <ProfileIcon id={person.icon} size={50} bartender={person.bartender} />
                </span>
                <span className="people-card-theme">{theme.name}</span>
              </div>
              <div className="people-card-body">
                <div className="people-card-name">
                  <strong>{person.name}</strong>
                  <span>{person.handle}</span>
                </div>
                <p className="people-card-bio">{person.bio || "No bio yet."}</p>
                <p className="people-card-look">
                  {skin.name} glass · {theme.name}
                </p>
                <p className="people-card-stats">
                  {person.drinks} {person.drinks === 1 ? "drink" : "drinks"} · {person.friends}{" "}
                  {person.friends === 1 ? "friend" : "friends"}
                </p>
                <div className="people-card-actions">
                  <button
                    type="button"
                    className="people-view"
                    aria-label={`View ${person.handle} profile`}
                    onClick={() => onOpenProfile(person.handle)}
                  >
                    View profile
                  </button>
                  {incoming ? (
                    <>
                      <button
                        type="button"
                        className="friend-btn friend-btn-incoming"
                        aria-label={`Accept friend request from ${person.handle}`}
                        disabled={friendBusy === person.handle}
                        onClick={() => onFriendAction(person.handle)}
                      >
                        {friendBusy === person.handle ? "…" : "Accept"}
                      </button>
                      <button
                        type="button"
                        className="friend-btn friend-btn-decline"
                        aria-label={`Decline friend request from ${person.handle}`}
                        disabled={friendBusy === person.handle}
                        onClick={() => onDeclineFriend(person.handle)}
                      >
                        Decline
                      </button>
                    </>
                  ) : (
                    <FriendButton
                      handle={person.handle}
                      relationship={relationship}
                      busy={friendBusy === person.handle}
                      onAction={onFriendAction}
                    />
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
