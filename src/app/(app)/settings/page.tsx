import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { isModuleType, modules } from "@/features/entries/modules/registry";
import { ProfileForm } from "@/features/profiles/components/profile-form";
import { getMyProfile } from "@/features/profiles/queries";
import {
  USERNAME_CHANGE_DAYS,
  nextUsernameChange,
} from "@/features/profiles/username";
import { DeleteAccount } from "@/features/settings/components/delete-account";
import { FriendSettings } from "@/features/settings/components/friend-settings";
import { TimeZoneSettings } from "@/features/settings/components/time-zone-settings";
import { ThemeSwitch } from "@/features/theme/theme-switch";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

// Your profile, what friends see, your day (sections and time zone), and
// your account.
export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-4xl leading-none font-bold tracking-tight sm:text-5xl">
        Settings
      </h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Settings />
      </Suspense>
    </main>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

async function Settings() {
  const supabase = await createClient();
  const [profile, settings, { data }] = await Promise.all([
    getMyProfile(),
    getMySettings(),
    supabase.auth.getClaims(),
  ]);
  if (!settings) return null; // The layout sends you to /welcome.
  const email =
    typeof data?.claims.email === "string" ? data.claims.email : undefined;
  const nextChange = nextUsernameChange(profile?.usernameChangedAt ?? null);
  const sections = settings.modules
    .filter(isModuleType)
    .filter((type) => !modules[type].retired);

  return (
    <>
      <Card aria-labelledby="settings-profile">
        <CardHeader>
          <h2 id="settings-profile" className="text-lg font-semibold">
            Profile
          </h2>
        </CardHeader>
        <p className="text-sm text-muted">
          What friends see. Your name can change any time; your username once
          every {USERNAME_CHANGE_DAYS} days, so friends can rely on it.
        </p>
        <ProfileForm
          initial={profile ?? undefined}
          submitLabel={profile ? "Save changes" : "Save"}
          usernameLocked={nextChange !== null}
          usernameNote={
            nextChange
              ? `You can change it again on ${dateFormat.format(nextChange)}.`
              : profile
                ? `You can change it once every ${USERNAME_CHANGE_DAYS} days. Friends will see the new one.`
                : undefined
          }
        />
      </Card>

      <Card aria-labelledby="settings-friends">
        <CardHeader>
          <h2 id="settings-friends" className="text-lg font-semibold">
            Friends
          </h2>
        </CardHeader>
        <FriendSettings
          initial={{
            moodSharing: settings.moodSharing,
            shareStreak: settings.shareStreak,
          }}
        />
      </Card>

      <Card aria-labelledby="settings-appearance">
        <CardHeader>
          <h2 id="settings-appearance" className="text-lg font-semibold">
            Appearance
          </h2>
        </CardHeader>
        <ThemeSwitch />
        <p className="text-sm text-muted">
          Follows your phone or computer until you pick one. Your choice is
          saved on this device.
        </p>
      </Card>

      <Card aria-labelledby="settings-day">
        <CardHeader>
          <h2 id="settings-day" className="text-lg font-semibold">
            Your day
          </h2>
          <Link
            href="/settings/sections"
            className="text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            Customize
          </Link>
        </CardHeader>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-foreground/80">
          {sections.map((type) => (
            <li key={type}>{modules[type].label}</li>
          ))}
        </ol>
        <TimeZoneSettings
          initial={settings.timeZone}
          zones={Intl.supportedValuesOf("timeZone")}
        />
      </Card>

      <Card aria-labelledby="settings-account">
        <CardHeader>
          <h2 id="settings-account" className="text-lg font-semibold">
            Account
          </h2>
        </CardHeader>
        {email && (
          <p className="text-sm text-muted">
            Signed in as <strong className="text-foreground">{email}</strong>
          </p>
        )}
        <SignOutButton />
        <Link
          href="/privacy"
          className="self-start text-sm underline underline-offset-4"
        >
          How your data is handled (Privacy)
        </Link>
        <DeleteAccount />
      </Card>
    </>
  );
}
