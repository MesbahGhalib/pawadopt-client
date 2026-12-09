import { useState } from "react";
import { inputClass, secondaryClass } from "../marketplace/styles";

export type CareTemplate = { instructions: string; instructionsBn?: string; contact?: string };
export type CarePack = CareTemplate & { healthNotes?: string; sentAt: string; receivedAt?: string };

export function carePackInput(data: FormData) {
  return {
    instructions: String(data.get("instructions") ?? "").trim(),
    instructionsBn: String(data.get("instructionsBn") ?? ""),
    healthNotes: String(data.get("healthNotes") ?? ""),
    contact: String(data.get("contact") ?? ""),
  };
}

export default function CarePackFields({ pack, template, canSaveTemplate, required = false }: {
  pack?: CarePack; template?: CareTemplate; canSaveTemplate: boolean; required?: boolean;
}) {
  const [useTemplate, setUseTemplate] = useState(false);
  const defaults = useTemplate ? template : pack;
  return <fieldset className="space-y-2">
    <legend className="font-semibold">Adoption care pack</legend>
    <p className="text-sm text-muted">These details are shared with the adopter. Vaccination status is taken from the pet listing.</p>
    {template && !useTemplate && <button type="button" className={secondaryClass} onClick={() => setUseTemplate(true)}>Fill from shelter template</button>}
    <div key={String(useTemplate)} className="space-y-2">
      <label className="grid gap-1">Feeding and care instructions<textarea name="instructions" required={required} maxLength={2500} className={inputClass} defaultValue={defaults?.instructions} /></label>
      <label className="grid gap-1">বাংলায় যত্নের নির্দেশনা (optional)<textarea name="instructionsBn" lang="bn" maxLength={2500} className={inputClass} defaultValue={defaults?.instructionsBn} /></label>
      <label className="grid gap-1">Known vaccine and deworming history<textarea name="healthNotes" maxLength={1000} className={inputClass} defaultValue={pack?.healthNotes} /></label>
      <label className="grid gap-1">Shelter contact to share<input name="contact" maxLength={250} className={inputClass} defaultValue={defaults?.contact} /></label>
    </div>
    {canSaveTemplate && <label className="block"><input type="checkbox" name="saveTemplate" /> Save instructions and contact as the shelter template</label>}
  </fieldset>;
}
