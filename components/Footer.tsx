"use client";
import { LINKS, REPO, COINGECKO_API } from "@/lib/config";
import { GitHubIcon, GlobeIcon, TelegramIcon, XIcon } from "./Icons";
import { useI18n } from "./I18n";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="px-4 sm:px-6 lg:px-8 pb-8 pt-4">
      <div className="border-t border-rule pt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-ink font-medium">
            {t.footer.developed}{" "}
            <a className="text-plim-600 hover:underline" href={LINKS.site} target="_blank" rel="noreferrer">
              KutluhanEth
            </a>
          </div>
          <p className="text-xs text-ink-3">
            <a className="hover:underline" href={COINGECKO_API} target="_blank" rel="noreferrer">
              {t.footer.data}
            </a>
            {" · "}
            <a className="hover:underline" href={REPO} target="_blank" rel="noreferrer">
              {t.footer.source}
            </a>
            {" · "}
            <a className="hover:underline" href="https://github.com/cruip/tailwind-dashboard-template" target="_blank" rel="noreferrer">
              {t.footer.template}
            </a>
          </p>
        </div>
        <div className="flex items-center gap-2 text-ink-2">
          {[
            [LINKS.x, "KutluhanEth on X", <XIcon key="x" />],
            [LINKS.telegram, "KutluhanEth on Telegram", <TelegramIcon key="t" />],
            [LINKS.github, "KutluhanEth on GitHub", <GitHubIcon key="g" />],
            [LINKS.site, "kutluhaneth.com", <GlobeIcon key="w" />],
          ].map(([href, label, icon]) => (
            <a
              key={label as string}
              href={href as string}
              target="_blank"
              rel="noreferrer"
              aria-label={label as string}
              className="w-9 h-9 rounded-full border border-rule bg-card flex items-center justify-center hover:border-navy-500 hover:text-navy-700 [&_svg]:w-4 [&_svg]:h-4"
            >
              {icon}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
