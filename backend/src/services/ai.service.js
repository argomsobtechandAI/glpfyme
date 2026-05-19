import OpenAI from 'openai';
import vision from '@google-cloud/vision';
import dotenv from 'dotenv';
import fs from 'fs';

import path from 'path';
import { PDFParse } from 'pdf-parse';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const analyzeBloodReport = async (filePath, expectedName = '') => {
  try {
    const fileExtension = path.extname(filePath).toLowerCase();

    if (fileExtension === '.pdf') {
      return await analyzePdf(filePath, expectedName);
    } else {
      return await analyzeImage(filePath, expectedName);
    }
  } catch (error) {
    console.error('AI Blood Report Error:', error);
    throw error;
  }
};

const analyzePdf = async (filePath, expectedName) => {
  const dataBuffer = fs.readFileSync(filePath);
  const parser = new PDFParse({ data: dataBuffer });
  const result = await parser.getText();
  const text = result.text;

  // Cleanup
  await parser.destroy();

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: `Analyze this blood report text and extract exactly 18 medical parameters, plus the patient name, overall summary, report collection date, and any other custom medical parameters.
        TEXT: ${text}

        SYSTEM INSTRUCTION:
        1. Extract the patient's full name printed on the report and return it in a "patient_name" field at the root level. If not found, return null.
        2. Extract the overall clinical summary of the findings (highlighting critical or anomalous parameters) and return it in a "summary" field at the root level.
        3. Extract the date when the blood sample was collected or the report was generated, formatted strictly as "YYYY-MM-DD", and return it in a "report_date" field at the root level. If not found, return null.
        4. Extract the values, units, and status for the following 18 parameters. 
        CATEGORIES:
        - Metabolic: Glucose, HbA1c
        - Lipid: Cholesterol, HDL, LDL, Triglycerides, VLDL
        - Liver: SGOT, SGPT, GGT, Bilirubin
        - Kidney: Creatinine, Urea, Uric Acid
        - Nutrients: Calcium, Vitamin D, Vitamin B12, TSH (Thyroid)
        
        5. If there are other clinical/medical markers, parameters, or tests present in the report that are not part of the standard 18 (e.g. cardiac markers like NT-proBNP, systemic markers like Homocysteine or hs-CRP, stress markers like Cortisol, hormones like Prolactin, inflammatory/autoimmune markers, blood counts, etc.), extract them dynamically! 
        Return them in a "custom_metrics" array at the root level of the JSON. For each custom metric, provide exactly:
        - name: name of the marker/parameter (e.g. "NT-proBNP", "Cortisol", "hs-CRP")
        - value: numerical or textual value
        - unit: unit as mentioned in the report (e.g. pg/mL, ug/dL) or null if none
        - status: "Normal", "High", or "Low" based on the lab's reference range
        - reference_range: the range provided by the lab (e.g., "< 125")

        Return a strict JSON format with fields for each category and parameter, "custom_metrics" array, and "patient_name", "summary", and "report_date" at the root level.`
      }
    ],
    response_format: { type: "json_object" }
  });

  return JSON.parse(response.choices[0].message.content);
};

const analyzeImage = async (filePath, expectedName) => {
  const base64Image = fs.readFileSync(filePath, { encoding: 'base64' });

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `SYSTEM INSTRUCTION: 
            1. First, assess the image quality. If the image is too blurry, too dark, cropped, or does NOT appear to be a medical lab report, return ONLY this JSON: { "error": "INSUFFICIENT_QUALITY", "message": "Give a specific reason (e.g., too blurry, cut off, etc.)" }.

            2. Extract the patient's full name printed on the report and return it in a "patient_name" field at the root level. If not found, return null.

            3. Extract the overall clinical summary of the findings (highlighting critical or anomalous parameters) and return it in a "summary" field at the root level.

            4. Extract the date when the blood sample was collected or the report was generated, formatted strictly as "YYYY-MM-DD", and return it in a "report_date" field at the root level. If not found, return null.

            5. Extract exactly 18 medical parameters. 
            CATEGORIES:
            1. Metabolic: Glucose, HbA1c
            2. Lipid: Cholesterol, HDL, LDL, Triglycerides, VLDL
            3. Liver: SGOT, SGPT, GGT, Bilirubin
            4. Kidney: Creatinine, Urea, Uric Acid
            5. Nutrients: Calcium, Vitamin D, Vitamin B12, TSH (Thyroid)

            For EACH parameter, return:
            - value: numerical value
            - unit: unit as mentioned in report (e.g., mg/dL, ng/mL)
            - status: "Normal", "High", or "Low" based on the lab's reference range.
            - reference_range: the range provided by the lab (e.g., "70-110").

            6. If there are other clinical/medical markers, parameters, or tests present in the report that are not part of the standard 18 (e.g. cardiac markers like NT-proBNP, systemic markers like Homocysteine or hs-CRP, stress markers like Cortisol, hormones like Prolactin, inflammatory/autoimmune markers, blood counts, etc.), extract them dynamically! 
            Return them in a "custom_metrics" array at the root level of the JSON. For each custom metric, provide exactly:
            - name: name of the marker/parameter (e.g. "NT-proBNP", "Cortisol", "hs-CRP")
            - value: numerical or textual value
            - unit: unit as mentioned in the report (e.g. pg/mL, ug/dL) or null if none
            - status: "Normal", "High", or "Low" based on the lab's reference range
            - reference_range: the range provided by the lab (e.g., "< 125")

            Return the response in a strict JSON format with "patient_name", "summary", "report_date" fields at the root level, "custom_metrics" array, and fields for categories. 
            Ensure all 18 parameters are present even if the value is null.`
          },
          {
            type: "image_url",
            image_url: {
              "url": `data:image/jpeg;base64,${base64Image}`,
            },
          },
        ],
      },
    ],
    max_tokens: 3000,
    response_format: { type: "json_object" }
  });

  return JSON.parse(response.choices[0].message.content);
};

export const analyzeFoodPhoto = async (filePath) => {
  try {
    const base64Image = fs.readFileSync(filePath, { encoding: 'base64' });

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are a highly specific clinical nutritionist AI. Identify the food items in this image with EXTREME specificity. 
              
              CRITICAL RULES:
              1. DO NOT use generic terms like 'various sweets', 'mixed platter', 'meal', 'assorted dishes', or 'Indian sweets'.
              2. You MUST break down the plate/platter and identify distinct items individually. For example, explicitly list 'Gulab Jamun', 'Rasgulla', 'Kaju Katli', 'Motichoor Ladoo', 'Peda', 'Jalebi'.
              3. If you see multiple items (like a Thali or 56 Bhog), you MUST be exhaustive. SCAN THE IMAGE SEQUENTIALLY (e.g., clockwise or top-to-bottom). Count every single bowl or distinct item. If you see 40 items, you MUST output 40 objects in the 'food_items' array. DO NOT stop early. The more distinct items you identify, the better. NEVER return a single array entry representing the whole platter.
              4. Provide a comprehensive, accurate nutritional breakdown for EACH identified item, including macros and micronutrients.`
            },
            {
              type: "image_url",
              image_url: {
                "url": `data:image/jpeg;base64,${base64Image}`,
                "detail": "high"
              },
            },
          ],
        },
      ],
      max_tokens: 4000,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "food_analysis_response",
          strict: true,
          schema: {
            type: "object",
            properties: {
              food_items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    portion: { type: "string" },
                    calories: { type: "number" },
                    protein: { type: "number" },
                    carbs: { type: "number" },
                    fats: { type: "number" },
                    fiber: { type: "number" },
                    micronutrients: {
                      type: "object",
                      properties: {
                        iron: { type: "string" },
                        calcium: { type: "string" },
                        potassium: { type: "string" },
                        vitamin_c: { type: "string" },
                        magnesium: { type: "string" }
                      },
                      required: ["iron", "calcium", "potassium", "vitamin_c", "magnesium"],
                      additionalProperties: false
                    }
                  },
                  required: ["name", "portion", "calories", "protein", "carbs", "fats", "fiber", "micronutrients"],
                  additionalProperties: false
                }
              },
              total_macros: {
                type: "object",
                properties: {
                  calories: { type: "number" },
                  protein: { type: "number" },
                  carbs: { type: "number" },
                  fats: { type: "number" },
                  fiber: { type: "number" }
                },
                required: ["calories", "protein", "carbs", "fats", "fiber"],
                additionalProperties: false
              },
              total_micronutrients: {
                type: "object",
                properties: {
                  iron: { type: "number" },
                  calcium: { type: "number" },
                  potassium: { type: "number" },
                  vitamin_c: { type: "number" },
                  magnesium: { type: "number" }
                },
                required: ["iron", "calcium", "potassium", "vitamin_c", "magnesium"],
                additionalProperties: false
              },
              health_insight: { type: "string" }
            },
            required: ["food_items", "total_macros", "total_micronutrients", "health_insight"],
            additionalProperties: false
          }
        }
      }
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('AI Food Analysis Error:', error);
    throw error;
  }
};
