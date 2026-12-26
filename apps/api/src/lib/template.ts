/**
 * Replaces supported template variables in WhatsApp message previews/bodies.
 */
export function interpolateTemplate(
  template: string,
  vars: { name: string; code: string; cafe: string; expiry?: string }
): string {
  return template
    .replace(/\{\{name\}\}/g, vars.name)
    .replace(/\{\{code\}\}/g, vars.code)
    .replace(/\{\{cafe\}\}/g, vars.cafe)
    .replace(/\{\{expiry\}\}/g, vars.expiry || '30 days');
}
