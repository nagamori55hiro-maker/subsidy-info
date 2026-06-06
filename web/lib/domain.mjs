export function formatDate(value) {
  return value ? value.replaceAll("-", "/") : "未定";
}

export function parseKeywords(value) {
  return [...new Set(
    String(value ?? "")
      .replaceAll(",", "、")
      .split("、")
      .map((item) => item.trim())
      .filter(Boolean)
  )];
}

export function matchedValues(condition, subsidy) {
  if (!condition.is_active) return [];
  const searchable = `${subsidy.title} ${subsidy.target} ${subsidy.summary}`;
  const regionMatches = !condition.prefecture
    || subsidy.prefecture === condition.prefecture
    || subsidy.region === "全国";
  const cityMatches = !condition.city || subsidy.city === condition.city;
  const industryMatches = !condition.industry || searchable.includes(condition.industry);
  const keywordMatches = condition.keywords.length === 0
    || condition.keywords.some((keyword) => searchable.includes(keyword));
  if (!regionMatches || !cityMatches || !industryMatches || !keywordMatches) return [];

  return [...new Set([
    condition.prefecture
      && (subsidy.prefecture === condition.prefecture || subsidy.region === "全国")
      ? condition.prefecture : null,
    condition.city && subsidy.city === condition.city ? condition.city : null,
    condition.industry && searchable.includes(condition.industry) ? condition.industry : null,
    ...condition.keywords.filter((keyword) => searchable.includes(keyword))
  ].filter(Boolean))];
}

export function createNotificationMessage(subsidy, matchedConditions) {
  return `【補助金情報】

名称：${subsidy.title}
地域：${subsidy.region}
対象：${subsidy.target}
締切：${formatDate(subsidy.deadline)}

一致条件：
${matchedConditions.map((value) => `・${value}`).join("\n")}

要約：
${subsidy.summary}

URL：
${subsidy.official_url}`;
}

export function daysUntil(deadline, now = new Date()) {
  if (!deadline) return null;
  const target = new Date(`${deadline}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
}

export function deadlineLabel(deadline, now = new Date()) {
  const days = daysUntil(deadline, now);
  if (days === null) return "締切未定";
  if (days < 0) return "受付終了";
  if (days === 0) return "本日締切";
  if (days <= 7) return `締切まで${days}日`;
  return formatDate(deadline);
}

export function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function uniquePrefectures(subsidies) {
  return [...new Set(subsidies.map((item) => item.prefecture).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "ja"));
}
