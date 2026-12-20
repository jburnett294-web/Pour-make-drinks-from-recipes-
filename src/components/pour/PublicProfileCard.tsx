import { ProfileScene } from "./ProfileScene";
import { useRef, type RefObject } from "react";

import { ProfileIcon, PROFILE_ICONS } from "./ProfileIcons";
import { flairById } from "@/lib/bartender";
import { glassSkinById, profileThemeById } from "@/lib/shop";
import type { PersonProfile, Relationship } from "@/lib/social";
import { FriendButton } from "./PeopleDirectory";

export type MakerDrinkEntry = {
  id: string;
  name: string;
  detail: string;
  likes: number;
  liked?: boolean;
  open: () => void;
};

function SmallHeart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.4 4.8 13.4a4.6 4.6 0 0 1 0-6.6 4.8 4.8 0 0 1 6.7 0l.5.5.5-.5a4.8 4.8 0 0 1 6.7 0 4.6 4.6 0 0 1 0 6.6Z" />
    </svg>
  );
}

export function PublicProfileCard({
  handle,
  profile,
  relationship,
  guest,
  friendBusy,
  friendError,
  drinks,
  onFriendAction,
  onDeclineFriend,
  onClose,
  onOpenDrink,
  dialogRef,
  closeButtonRef,
}: {
  handle: string;
  profile: PersonProfile;
  relationship: Relationship;
  guest: boolean;
  friendBusy: boolean;
  friendError: string | null;
  drinks: MakerDrinkEntry[];
  onFriendAction: (handle: string) => void;
  onDeclineFriend: (handle: string) => void;
  onClose: () => void;
  onOpenDrink: (entry: MakerDrinkEntry) => void;
  dialogRef: RefObject<HTMLDivElement | null>;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
}) {
  const fallbackRef = useRef<HTMLDivElement>(null);
  const modalRef = dialogRef.current ? dialogRef : fallbackRef;
  const theme = profileThemeById(profile.theme);
  const skin = glassSkinById(profile.glassSkin);
  const iconName =
    profile.icon === "bartender"
      ? "Custom bartender"
      : PROFILE_ICONS.find((icon) => icon.id === profile.icon)?.name ?? "Profile icon";
  const flair = flairById(profile.bartender.flair);

  return (
    <div
      className="modal open creator-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-title"
      ref={modalRef}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const buttons = modalRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])");
        if (!buttons || buttons.length === 0) return;
        const first = buttons[0]!;
        const last = buttons[buttons.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`mbox maker-card public-profile profile-theme-${profile.theme}`}
        data-profile-theme={profile.theme}
        data-profile-icon={profile.icon}
        data-profile-skin={profile.glassSkin}
      >
        <button
          type="button"
          className="maker-close"
          aria-label="Close maker profile"
          ref={closeButtonRef}
          onClick={onClose}
        >
          ×
        </button>

        <div className="public-profile-banner">
          <ProfileScene theme={profile.theme} />
          <span className={`public-profile-avatar public-profile-flair-${profile.bartender.flair}`} data-flair={profile.bartender.flair}>
            <ProfileIcon id={profile.icon} size={72} bartender={profile.bartender} />
          </span>
          <div className="public-profile-head">
            <p className="public-profile-eyebrow">
              <span>Community maker</span>
              {profile.real ? <em>Pour account</em> : null}
            </p>
            <h2 id="creator-title">{handle}</h2>
            <p className="public-profile-name">{profile.name}</p>
          </div>
        </div>

        <p className="public-profile-bio">{profile.bio || "No bio yet."}</p>

        <div className="public-profile-look" aria-label="Profile style">
          <span className="public-profile-look-chip">
            <i className="look-dot" style={{ background: theme.accent }} aria-hidden="true" />
            {theme.name} theme
          </span>
          <span className="public-profile-look-chip">
            <i className={`look-glass look-glass-${profile.glassSkin}`} data-skin={profile.glassSkin} aria-hidden="true" />
            {skin.name} glass
          </span>
          <span className="public-profile-look-chip">{iconName}</span>
          {profile.bartender.flair !== "none" ? (
            <span className="public-profile-look-chip">{flair.name} flair</span>
          ) : null}
        </div>

        <div className="public-profile-friend">
          {relationship === "incoming" ? (
            <>
              <button
                type="button"
                className="friend-btn friend-btn-incoming"
                aria-label={`Accept friend request from ${handle}`}
                disabled={friendBusy}
                onClick={() => onFriendAction(handle)}
              >
                {friendBusy ? "…" : "Accept request"}
              </button>
              <button
                type="button"
                className="friend-btn friend-btn-decline"
                aria-label={`Decline friend request from ${handle}`}
                disabled={friendBusy}
                onClick={() => onDeclineFriend(handle)}
              >
                Decline
              </button>
            </>
          ) : (
            <FriendButton
              handle={handle}
              relationship={relationship}
              busy={friendBusy}
              onAction={onFriendAction}
            />
          )}
          {guest ? (
            <span className="public-profile-friend-note">Guest mode: friends stay on this device.</span>
          ) : null}
        </div>
        {friendError ? (
          <p className="people-error" role="alert">
            {friendError}
          </p>
        ) : null}

        <dl className="maker-stats">
          <div>
            <dt>Drinks</dt>
            <dd>{profile.drinks}</dd>
          </div>
          <div>
            <dt>Hearts</dt>
            <dd>{profile.hearts}</dd>
          </div>
          <div>
            <dt>Downloads</dt>
            <dd>{profile.downloads}</dd>
          </div>
          <div>
            <dt>Friends</dt>
            <dd>{profile.friends}</dd>
          </div>
        </dl>

        <h3 className="maker-list-title">Their drinks</h3>
        {drinks.length > 0 ? (
          <ul className="maker-drinks">
            {drinks.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onOpenDrink(entry)}
                  title={`Open ${entry.name}`}
                >
                  <span className="maker-drink-copy">
                    <strong>{entry.name}</strong>
                    <small>{entry.detail}</small>
                  </span>
                  <span className="maker-drink-hearts">
                    <SmallHeart filled={Boolean(entry.liked)} />
                    <span>{entry.likes}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="maker-drinks-empty">No shared drinks yet.</p>
        )}
      </div>
    </div>
  );
}
