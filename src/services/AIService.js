import logger from "../utils/logger.js";
import AppError from "../utils/AppError.js";
import AnalyticsService from "./AnalyticsService.js";
import OpenAI from "openai";

/**
 * Builds a compact data snapshot for the LLM prompt.
 */
async function buildSummarySnapshot(userRole) {
    const [kpis, topProducts, stockouts, abcAnalysis, salesTrend] = await Promise.all([
        AnalyticsService.getDashboardKPIs(null, null, userRole),
        AnalyticsService.getTopProducts(5, userRole),
        AnalyticsService.getStockoutPredictions(),
        AnalyticsService.getABCAnalysis(userRole),
        AnalyticsService.getSalesTrend(userRole),
    ]);

    const abcCounts = { A: 0, B: 0, C: 0 };
    abcAnalysis.forEach((p) => abcCounts[p.category]++);

    return { kpis, topProducts, stockouts, abcCounts, salesTrend };
}

class AIService {
    static async getInventoryAnalysis(userRole) {
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            throw new AppError(
                "GROQ_API_KEY is not configured. Add it to your backend .env file to enable AI analysis.",
                503
            );
        }

        let snapshot;
        try {
            snapshot = await buildSummarySnapshot(userRole);
        } catch (err) {
            logger.error(`AI snapshot build failed: ${err.message}`);
            throw new AppError("Failed to collect data for AI analysis", 500);
        }

        const { kpis, topProducts, stockouts, abcCounts, salesTrend } = snapshot;

        const prompt = `You are a senior inventory analyst reviewing the following real-time data from an inventory management system.

## BUSINESS METRICS
- Total Revenue (all time): $${kpis.totalRevenue?.toFixed(2) || 0}
- Total Sales Transactions: ${kpis.totalSales || 0}
- Total Purchases Cost: $${kpis.totalPurchase?.toFixed(2) || 0}
- Net Cash Flow: $${kpis.netFlow?.toFixed(2) || 0}
- Total Products in Catalogue: ${kpis.totalProducts || 0}
- Total Inventory Units (all warehouses): ${kpis.totalInventoryUnits || 0}

## SALES TREND
${salesTrend.length > 0
                ? salesTrend.map((t) => `- ${t._id}: $${t.revenue.toFixed(2)} (${t.salesCount} sales)`).join("\n")
                : "No recent sales trend data."}

## TOP SELLING PRODUCTS
${topProducts.length > 0
                ? topProducts.map((p, i) => `${i + 1}. ${p.name} (SKU: ${p.sku}) — ${p.totalSold} units sold, $${p.revenue?.toFixed(2)} revenue`).join("\n")
                : "No sales data recorded yet."}

## ABC CLASSIFICATION
- Class A products (drive top 70% revenue): ${abcCounts.A}
- Class B products (next 20%): ${abcCounts.B}
- Class C products (bottom 10%): ${abcCounts.C}

## STOCKOUT RISK ALERTS
${stockouts.length > 0
                ? stockouts.slice(0, 10).map((s) => `- ${s.name} (SKU: ${s.sku}): ${s.currentStock} units left, ${s.dailyVelocity} units/day → ${s.daysRemaining} days remaining`).join("\n")
                : "No products at critical stock risk currently."}

---

Please provide a concise, expert-level business analysis. You must return your response inside a valid JSON object matching exactly the structure below. DO NOT return markdown backticks or any other text before/after the JSON.
{
  "overallHealth": "[2-3 sentences max on general business health]",
  "salesInsights": "[Key insights about sales trends and revenue]",
  "salesChartParams": [ {"month": "YYYY-MM", "revenue": 1000} ],
  "productInsights": "[Key insights about best-selling products and ABC classification]",
  "productChartParams": [ {"name": "Actual Product Name", "revenue": 1000} ],
  "stockInsights": "[Specific stockout risks or concerns, with urgency]",
  "stockChartParams": [ {"name": "Actual Product Name", "daysRemaining": 10} ],
  "recommendations": ["[Recommendation 1]", "[Recommendation 2]", "[Recommendation 3]"]
}

CRITICAL: Use ONLY the exact products and data provided above to populate the chart params arrays. DO NOT invent or mock data (e.g., do not use "Product 2", "Product 3" unless they actually exist in the data). If there are fewer than 5 items, only output the items that exist. If an array has no data, return an empty array [].`;

        try {
            const client = new OpenAI({
                apiKey,
                baseURL: "https://api.groq.com/openai/v1",
            });

            const completion = await client.chat.completions.create({
                model: "llama-3.1-8b-instant",
                messages: [
                    {
                        role: "system",
                        content: "You are a senior inventory and business analyst. Return ONLY a valid JSON object. No Markdown.",
                    },
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                max_tokens: 1500,
                response_format: { type: "json_object" }
            });

            let text = completion.choices[0].message.content;
            logger.info("AI analysis generated successfully via Groq");

            // Clean up possible markdown fences
            if (text.startsWith("\`\`\`json")) text = text.replace("\`\`\`json", "");
            if (text.endsWith("\`\`\`")) text = text.slice(0, -3);
            text = text.trim();

            return JSON.parse(text);
        } catch (err) {
            logger.error(`Groq API call failed: ${err.message}`);
            throw new AppError(`AI analysis failed: ${err.message}`, 502);
        }
    }
}

export default AIService;
