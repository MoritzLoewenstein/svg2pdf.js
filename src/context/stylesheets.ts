import { compare as compareSpecificity } from "specificity";

export class StyleSheets {
  private readonly styleSheets: CSSStyleSheet[] = [];

  constructor(root: Element) {
    this.parseCssSheets(
      Array.from(
        root.querySelectorAll("style"),
        (style) => style.textContent ?? "",
      ),
    );
  }

  parseCssSheets(sheetTexts: string[]): void {
    for (const sheetText of sheetTexts) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(sheetText);
      for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
        const cssRule = sheet.cssRules[i];
        if (!(cssRule instanceof CSSStyleRule)) {
          sheet.deleteRule(i);
          continue;
        }
        const cssStyleRule = cssRule as CSSStyleRule;
        if (cssStyleRule.selectorText.indexOf(",") >= 0) {
          sheet.deleteRule(i);
          const body = cssStyleRule.cssText.substring(
            cssStyleRule.selectorText.length,
          );
          const selectors = StyleSheets.splitSelectorAtCommas(
            cssStyleRule.selectorText,
          );
          for (let j = 0; j < selectors.length; j++) {
            sheet.insertRule(selectors[j] + body, i + j);
          }
        }
      }
      this.styleSheets.push(sheet);
    }
  }

  public static splitSelectorAtCommas(selectorText: string): string[] {
    if (selectorText.trim().length === 0) {
      return [];
    }

    const initialRegex = /,|["']/g;
    const closingDoubleQuotesRegex = /\\[\s\S]|"/g;
    const closingSingleQuotesRegex = /\\[\s\S]|'/g;
    const parts = [];

    let state: "initial" | "withinQuotes" = "initial";

    let match;
    let lastCommaIndex = -1;
    let closingQuotesRegex = closingDoubleQuotesRegex;
    for (let i = 0; i < selectorText.length; ) {
      switch (state) {
        case "initial":
          initialRegex.lastIndex = i;
          match = initialRegex.exec(selectorText);
          if (match) {
            if (match[0] === ",") {
              parts.push(
                selectorText
                  .substring(lastCommaIndex + 1, initialRegex.lastIndex - 1)
                  .trim(),
              );
              lastCommaIndex = initialRegex.lastIndex - 1;
            } else {
              state = "withinQuotes";
              closingQuotesRegex =
                match[0] === '"'
                  ? closingDoubleQuotesRegex
                  : closingSingleQuotesRegex;
            }
            i = initialRegex.lastIndex;
          } else {
            parts.push(selectorText.substring(lastCommaIndex + 1).trim());
            i = selectorText.length;
          }
          break;
        case "withinQuotes":
          closingQuotesRegex.lastIndex = i;
          match = closingQuotesRegex.exec(selectorText);
          if (!match) {
            i = selectorText.length;
          } else {
            i = closingQuotesRegex.lastIndex;
            if (match[0].length === 1) {
              state = "initial";
            }
          }
          break;
      }
    }

    return parts;
  }

  getPropertyValue(node: Element, propertyCss: string): string | undefined {
    const matchingRules = [];
    for (const sheet of this.styleSheets) {
      for (let i = 0; i < sheet.cssRules.length; i++) {
        const rule = sheet.cssRules[i] as CSSStyleRule;
        if (
          rule.style.getPropertyValue(propertyCss) &&
          node.matches(rule.selectorText)
        ) {
          matchingRules.push(rule);
        }
      }
    }
    if (matchingRules.length === 0) {
      return undefined;
    }
    const compare = (a: CSSStyleRule, b: CSSStyleRule): -1 | 0 | 1 => {
      const priorityA = a.style.getPropertyPriority(propertyCss);
      const priorityB = b.style.getPropertyPriority(propertyCss);
      if (priorityA !== priorityB) {
        return priorityA === "important" ? 1 : -1;
      }
      return compareSpecificity(a.selectorText, b.selectorText);
    };
    const mostSpecificRule = matchingRules.reduce(
      (previousValue, currentValue) =>
        compare(previousValue, currentValue) === 1
          ? previousValue
          : currentValue,
    );
    return mostSpecificRule.style.getPropertyValue(propertyCss) || undefined;
  }
}
