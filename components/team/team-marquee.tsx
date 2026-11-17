import { Marquee } from "@/components/ui/marquee";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/lib/team";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toLocaleUpperCase("tr");
}

export function TeamTile({ member, className }: { member: TeamMember; className?: string }) {
  return (
    <div className={cn("relative h-48 w-40 shrink-0 overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/15", className)}>
      {member.image ? (
        <img src={member.image} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-mid to-brand-navy font-serif text-5xl text-white/90">
          {initials(member.name)}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-3 pt-10">
        <p className="text-sm font-semibold leading-tight text-white">{member.name}</p>
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/70">{member.role}</p>
      </div>
    </div>
  );
}

/**
 * Çapraz duran, ters yönlerde akan iki sıra ekip kartı. Dekoratiftir (aria-hidden);
 * kişiler sayfada ayrıca listelenmelidir. Üzerine gelince durur, hareket azaltmada sabittir.
 */
export function TeamMarquee({ members, duration = "55s", className }: { members: TeamMember[]; duration?: string; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative overflow-hidden", className)}>
      <div className="absolute left-1/2 top-1/2 flex w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-[9deg] flex-col gap-4">
        <Marquee duration={duration} gap="1rem">
          {members.map((member) => (
            <TeamTile key={member.name} member={member} />
          ))}
        </Marquee>
        <Marquee duration={duration} gap="1rem" reverse>
          {[...members].reverse().map((member) => (
            <TeamTile key={member.name} member={member} />
          ))}
        </Marquee>
      </div>
    </div>
  );
}
