import { captionSizes, defaultSettings, isSettingValue, settingSchemas } from "@mahmood/contracts";
import type { SettingName, Settings } from "@mahmood/contracts";
import type { EventHub } from "../events/eventHub";
import type { Orchestrator, OrchestratorResult, ToolSet } from "../orchestrator";

type Command = "slower" | "faster" | "larger" | "smaller" | "reset";
const commands = new Map<string, [Command, boolean]>([
  ["speak slower", ["slower", false]],
  ["speak faster", ["faster", false]],
  ["make captions bigger", ["larger", false]],
  ["make captions smaller", ["smaller", false]],
  ["reset settings", ["reset", false]],
  ["آهسته تر صحبت کن", ["slower", true]],
  ["سریع تر صحبت کن", ["faster", true]],
  ["زیرنویس را بزرگ تر کن", ["larger", true]],
  ["زیرنویس را کوچک تر کن", ["smaller", true]],
  ["برگرد به حالت عادی", ["reset", true]],
]);

const persianSizes = {
  small: "کوچک",
  medium: "متوسط",
  large: "بزرگ",
  "extra-large": "خیلی بزرگ",
};

function readSettings(header: string | undefined): Settings {
  const settings = { ...defaultSettings };
  if (!header || header.length > 512) return settings;
  try {
    const saved: unknown = JSON.parse(header);
    if (saved === null || typeof saved !== "object") return settings;
    for (const name of Object.keys(settingSchemas) as SettingName[]) {
      const value = (saved as Record<string, unknown>)[name];
      if (isSettingValue(name, value)) Object.assign(settings, { [name]: value });
    }
  } catch {
    // An invalid snapshot falls back to defaults.
  }
  return settings;
}

export function createQuickSettings(hub: EventHub, tools: ToolSet) {
  let settings: Settings | undefined;
  hub.subscribe((event) => {
    if (event.type === "settings_reset") settings = { ...defaultSettings };
    if (event.type === "setting_changed") {
      settings = { ...(settings ?? defaultSettings), [event.name]: event.value };
    }
  });

  return {
    initialize(header?: string) {
      settings ??= readSettings(header);
    },
    wrap(orchestrator: Orchestrator): Orchestrator {
      return {
        async handle(text, options): Promise<OrchestratorResult> {
          const normalized = text.toLowerCase().trim().replace(/[.!?؟]+$/u, "").trim()
            .replace(/[\s\u200c]+/gu, " ");
          const match = commands.get(normalized);
          if (!match || options?.history) return orchestrator.handle(text, options);
          const [command, persian] = match;
          const current = settings ?? defaultSettings;
          const tool = command === "reset" ? "reset_settings" : "update_setting";
          hub.emit({ type: "state", state: "thinking" });
          hub.emit({ type: "agent", agent: "orchestrator" });
          hub.emit({ type: "agent", agent: "settings" });
          hub.emit({ type: "tool_call", tool, status: "started" });
          let reply: string;
          if (command === "reset") {
            await tools.reset_settings.execute({});
            reply = persian ? "همه چیز به حالت عادی برگشت" : "Accessibility settings reset.";
          } else if (command === "slower" || command === "faster") {
            const { min, max } = settingSchemas.speechRate;
            const delta = command === "slower" ? -20 : 20;
            const value = Math.max(min, Math.min(max, (Math.round(current.speechRate * 100) + delta) / 100));
            await tools.update_setting.execute({ name: "speechRate", value });
            reply = persian ? `سرعت گفتار: ${value} برابر` : `Speech speed is ${value}×.`;
          } else {
            const step = command === "larger" ? 1 : -1;
            const index = Math.max(0, Math.min(captionSizes.length - 1, captionSizes.indexOf(current.captionSize) + step));
            const value = captionSizes[index]!;
            await tools.update_setting.execute({ name: "captionSize", value });
            reply = persian ? `اندازهٔ زیرنویس: ${persianSizes[value]}` : `Caption size is ${value.replace("-", " ")}.`;
          }
          hub.emit({ type: "tool_call", tool, status: "succeeded" });
          hub.emit({ type: "state", state: "speaking" });
          return { status: "succeeded", agent: "settings", reply };
        },
      };
    },
  };
}
