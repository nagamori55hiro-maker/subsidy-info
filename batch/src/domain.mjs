import { createHash } from "node:crypto";

export function contentHash({ title, deadline, officialUrl }) {
  return createHash("sha256")
    .update(`${title}|${deadline}|${officialUrl}`)
    .digest("hex");
}

export function matchCondition(condition, subsidy) {
  const searchable = [subsidy.title, subsidy.target, subsidy.summary].join(" ");
  const regionMatches =
    !condition.prefecture ||
    subsidy.prefecture === condition.prefecture ||
    subsidy.region === "全国";
  const cityMatches = !condition.city || subsidy.city === condition.city;
  const industryMatches =
    !condition.industry || searchable.includes(condition.industry);
  const keywordMatches =
    condition.keywords.length === 0 ||
    condition.keywords.some((keyword) => searchable.includes(keyword));

  if (!regionMatches || !cityMatches || !industryMatches || !keywordMatches) {
    return [];
  }

  return [
    condition.prefecture &&
      (subsidy.prefecture === condition.prefecture || subsidy.region === "全国")
      ? condition.prefecture
      : null,
    condition.city && subsidy.city === condition.city ? condition.city : null,
    condition.industry && searchable.includes(condition.industry)
      ? condition.industry
      : null,
    ...condition.keywords.filter((keyword) => searchable.includes(keyword)),
  ].filter((value, index, values) => value && values.indexOf(value) === index);
}

export function createNotificationMessage(subsidy, matchedConditions) {
  const deadline = subsidy.deadline?.replaceAll("-", "/") ?? "未定";
  const bullets = matchedConditions.map((value) => `・${value}`).join("\n");
  return `【補助金情報】

名称：${subsidy.title}
地域：${subsidy.region}
対象：${subsidy.target}
締切：${deadline}

一致条件：
${bullets}

要約：
${subsidy.summary}

URL：
${subsidy.officialUrl}`;
}
