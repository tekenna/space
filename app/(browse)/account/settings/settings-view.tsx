"use client";

import { Bell, CreditCard, MonitorSmartphone, PlayCircle, Shield, User } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Slider } from "radix-ui";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Field, Segmented, Toggle } from "@/components/ui/primitives";
import { people } from "@/lib/data";
import { useStore, type Settings } from "@/lib/store";
import { regionNames } from "@/components/viewer/state-dialog";

type Section = "profile" | "playback" | "notifications" | "privacy" | "devices";
const nav: { id: Section | "billing"; label: string; Icon: typeof User; href?: string }[] = [
  { id: "profile", label: "Profile", Icon: User },
  { id: "playback", label: "Playback & captions", Icon: PlayCircle },
  { id: "notifications", label: "Notifications", Icon: Bell },
  { id: "privacy", label: "Privacy & safety", Icon: Shield },
  { id: "devices", label: "Devices", Icon: MonitorSmartphone },
  { id: "billing", label: "Plan & billing", Icon: CreditCard, href: "/account/plan" },
];

const defaults: Partial<Settings> = { captions: true, captionSize: "M", audioDescription: false, dataSaver: false, reduceMotion: false };

export function SettingsView() {
  const [section, setSection] = useState<Section>("playback");
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.setSetting);
  const region = useStore((s) => s.region);
  const setRegion = useStore((s) => s.setRegion);
  const [vol, setVol] = useState(80);
  const [chatSounds, setChatSounds] = useState(false);
  const capPx = { S: 16, M: 20, L: 26 }[settings.captionSize];

  return (
    <main className="page flex flex-col gap-8 lg:flex-row" style={{ paddingTop: 104 }}>
      <aside className="flex w-full flex-col gap-6 lg:w-[260px]">
        <h1 className="display text-[30px] md:text-[36px]">Settings</h1>
        <nav className="sp-side no-scrollbar flex-row overflow-x-auto lg:flex-col" style={{ width: "auto" }} aria-label="Settings sections">
          {nav.map(({ id, label, Icon, href }) =>
            href ? (
              <Link key={id} href={href} className="whitespace-nowrap"><Icon className="sp-icon" />{label}</Link>
            ) : (
              <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); setSection(id as Section); }} className={`relative whitespace-nowrap ${section === id ? "is-active" : ""}`} aria-current={section === id ? "page" : undefined}>
                <Icon className="sp-icon" />
                {label}
              </a>
            ),
          )}
        </nav>
      </aside>

      <AnimatePresence mode="wait">
        <motion.div key={section} className="flex min-w-0 flex-1 flex-col gap-10" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
          {section === "playback" && (
            <>
              <Group title="Captions">
                <Row t="Show captions by default" d="Turn on captions whenever a screening has them."><Toggle checked={settings.captions} onChange={(v) => set("captions", v)} label="Captions by default" /></Row>
                <Row t="Caption language" d="Used when the screening offers it."><select className="sp-select"><option>English</option><option>French</option><option>Yorùbá</option></select></Row>
                <Row t="Caption size" d="Applies in every room and the lobby.">
                  <Segmented label="Caption size" value={settings.captionSize} onChange={(v) => set("captionSize", v)} options={[{ value: "S", label: "Small" }, { value: "M", label: "Medium" }, { value: "L", label: "Large" }]} />
                </Row>
                <div className="relative overflow-hidden rounded-lg" style={{ aspectRatio: "16/6" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/stills/charade.jpg" alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-5 text-center">
                    <motion.span layout style={{ display: "inline-block", background: "rgba(0,0,0,.72)", padding: "4px 12px", borderRadius: 6, fontSize: capPx, fontWeight: 500, opacity: settings.captions ? 1 : 0.25 }}>(suspenseful music)</motion.span>
                  </span>
                  <Badge tone="onart" className="absolute left-3 top-3">Preview</Badge>
                </div>
              </Group>
              <Group title="Sound & picture">
                <Row t="Starting film volume" d="You can change it any time in the player.">
                  <div className="flex w-[200px] items-center gap-3">
                    <Slider.Root className="relative flex h-5 flex-1 touch-none select-none items-center" value={[vol]} max={100} onValueChange={([v]) => setVol(v)} aria-label="Starting film volume">
                      <Slider.Track className="sp-slider__track"><Slider.Range className="sp-slider__fill" /></Slider.Track>
                      <Slider.Thumb className="block h-4 w-4 rounded-full outline-none" style={{ background: "var(--ink)" }} />
                    </Slider.Root>
                    <span className="sp-mono w-9 text-right text-[12px] text-ink-muted">{vol}%</span>
                  </div>
                </Row>
                <Row t="Chat sounds" d="A soft tick for new messages in rooms."><Toggle checked={chatSounds} onChange={setChatSounds} label="Chat sounds" /></Row>
                <Row t="Data saver" d="Caps quality at 480p on mobile data."><Toggle checked={settings.dataSaver} onChange={(v) => set("dataSaver", v)} label="Data saver" /></Row>
                <Row t="Audio description" d="Plays the described track when available."><Toggle checked={settings.audioDescription} onChange={(v) => set("audioDescription", v)} label="Audio description" /></Row>
                <Row t="Reduce motion" d="Turns off hero zooms, floating reactions and other animation."><Toggle checked={settings.reduceMotion} onChange={(v) => set("reduceMotion", v)} label="Reduce motion" /></Row>
                <Row t="Autoplay trailers" d="On the home page hero only."><Toggle checked={settings.autoplayTrailers} onChange={(v) => set("autoplayTrailers", v)} label="Autoplay trailers" /></Row>
              </Group>
              <Group title="Rooms">
                <Row t="Join with microphone off" d="Always on. You can unmute once you're in."><Toggle checked disabled onChange={() => {}} label="Join muted, always on" /></Row>
                <Row t="Join with camera off" d="Always on. Turn your camera on from the room."><Toggle checked disabled onChange={() => {}} label="Camera off, always on" /></Row>
                <Row t="Who can invite me" d="People who can send you private screening invites."><select className="sp-select"><option>Anyone with my email</option><option>People I follow</option><option>Nobody</option></select></Row>
              </Group>
            </>
          )}
          {section === "notifications" && (
            <Group title="Notifications">
              <Row t="Email reminders" d="With a link straight to the lobby."><Toggle checked={settings.emailReminders} onChange={(v) => set("emailReminders", v)} label="Email reminders" /></Row>
              <Row t="Browser notifications" d="When the lobby opens and when a waitlist seat frees up.">
                <Toggle checked={settings.pushReminders} onChange={async (v) => { if (v && "Notification" in window) await Notification.requestPermission(); set("pushReminders", v); }} label="Browser notifications" />
              </Row>
              <Row t="Remind me" d="Before screenings you reserve.">
                <select className="sp-select" value={settings.reminderLead} onChange={(e) => set("reminderLead", Number(e.target.value) as 15 | 30 | 60)}>
                  <option value={15}>15 minutes before</option><option value={30}>30 minutes before</option><option value={60}>1 hour before</option>
                </select>
              </Row>
              <Row t="Friends' activity" d="When friends reserve something you might like."><Toggle checked={settings.friendsActivity} onChange={(v) => set("friendsActivity", v)} label="Friends' activity" /></Row>
              <Row t="News and offers" d="New collections, festivals and plan offers."><Toggle checked={settings.marketing} onChange={(v) => set("marketing", v)} label="News and offers" /></Row>
            </Group>
          )}
          {section === "profile" && (
            <Group title="Profile">
              <div className="grid max-w-[560px] gap-4">
                <Field label="Name"><input className="sp-input" defaultValue={people.me.name} /></Field>
                <Field label="Email" hint="✓ Verified"><input className="sp-input" defaultValue="ada.okafor@example.com" /></Field>
                <Field label="Timezone" hint="All screening times are shown in this timezone."><select className="sp-select"><option>West Africa Time (WAT)</option></select></Field>
                <Field label="Region" hint="Detected from your connection. Film rights decide which screenings you can join.">
                  <select className="sp-select" value={region} onChange={(e) => { setRegion(e.target.value); toast(`Region set to ${regionNames[e.target.value]}`); }}>
                    {Object.entries(regionNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              </div>
            </Group>
          )}
          {section === "privacy" && (
            <Group title="Privacy & safety">
              <Row t="Show me in People lists" d="Friends always see you; others see a count only."><Toggle checked onChange={() => toast("Saved")} label="Show me in People lists" /></Row>
              <Row t="Blocked people" d="They can't invite you or see your messages."><span className="text-[13px] text-ink-faint">None</span></Row>
              <Row t="Download my data" d="Your reservations, orders and chat you've sent."><Button size="sm" onClick={() => toast("We'll email a download link within a day")}>Request</Button></Row>
              <Row t="Delete account" d="Tickets for upcoming screenings are refunded where the policy allows."><Button size="sm" variant="danger" onClick={() => toast.error("Contact support to delete your account")}>Delete</Button></Row>
            </Group>
          )}
          {section === "devices" && (
            <Group title="Devices">
              {[["Chrome on macOS", "This device · Lagos"], ["Safari on iPhone", "Last used yesterday · Lagos"]].map(([d, s], i) => (
                <Row key={d} t={d} d={s}>{i === 0 ? <Badge tone="free">Active</Badge> : <Button size="sm" variant="ghost" onClick={() => toast("Signed out of that device")}>Sign out</Button>}</Row>
              ))}
            </Group>
          )}
          <div className="flex gap-2.5">
            <Button variant="primary" onClick={() => toast.success("Settings saved")}>Save changes</Button>
            <Button variant="ghost" onClick={() => { Object.entries(defaults).forEach(([k, v]) => set(k as keyof Settings, v as never)); toast("Reset to defaults"); }}>Reset to defaults</Button>
          </div>
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="m-0 mb-3 text-[20px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ t, d, children }: { t: string; d: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line py-4">
      <div className="flex flex-col gap-0.5">
        <b className="text-[15px]">{t}</b>
        <span className="text-[13px] text-ink-muted">{d}</span>
      </div>
      {children}
    </div>
  );
}
