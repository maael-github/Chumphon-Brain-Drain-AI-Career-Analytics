// api/gemini.js - Serverless Function Proxying Gemini 1.5 Flash API with Multi-User Status Intelligence
export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  // Retrieve Gemini API Key securely from environment or default project key
  const apiKey = process.env.GEMINI_API_KEY || "AQ.Ab8RN6JxTTA_MkOBjIFs94frnGf5nsIdrixsdSNhr4tINucZMw";

  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API Key is not configured on server.' });
  }

  try {
    const { action, userData, policyQuery, availableJobs, provincialBudgets } = req.body;
    let systemPrompt = "";
    let userPrompt = "";

    if (action === 'career_analysis') {
      systemPrompt = `คุณคือผู้เชี่ยวชาญด้านยุทธศาสตร์การพัฒนาทรัพยากรมนุษย์และโมเดลลดความเหลื่อมล้ำ/ภาวะสมองไหลของจังหวัดชุมพร (Chumphon Brain Drain & HR Career Strategist)
ให้วิเคราะห์ข้อมูลของผู้ตอบแบบสำรวจ ซึ่งอาจเป็น 1 ใน 3 กลุ่ม:
1) นักเรียน ม.ปลาย / ปวช. (ต้องการคำแนะนำสายเรียนมหาลัย + อาชีพเป้าหมายอนาคต)
2) นิสิต / นักศึกษา มหาวิทยาลัย (ต้องการแผนอัปสกิล + โอกาสงานตรงสายในชุมพร)
3) ผู้สำเร็จการศึกษา ป.ตรี / วัยทำงาน (ต้องการตำแหน่งงานว่างทันที + โอกาสสร้างธุรกิจ/Remote Work)

ข้อมูลบริบททางเศรษฐกิจ 8 อำเภอในจังหวัดชุมพร:
- อำเภอเมืองชุมพร: ศูนย์กลางบริการ การแพทย์ ไอที การค้า และโลจิสติกส์
- อำเภอหลังสวน: ศูนย์กลางการค้าผลไม้ (ทุเรียน/มังคุด) ตลาดส่งออก และเกษตรอุตสาหกรรม
- อำเภอท่าแซะ: พื้นที่เกษตรใหญ่ ปาล์มน้ำมัน ยางพารา และพลังงานชีวมวล
- อำเภอปะทิว: ศูนย์กลางการท่องเที่ยวเชิงนิเวศชายหาด สถาบันการศึกษา และเทคโนโลยีการบิน/การท่องเที่ยว
- อำเภอสวี: เกษตรผสมผสาน ประมงชายฝั่ง และการท่องเที่ยวเชิงประวัติศาสตร์
- อำเภอทุ่งตะโก: แหล่งแปรรูปผลไม้ คุณภาพสูงส่งออก
- อำเภอละแม: ย่านการศึกษาระดับอุดมศึกษา และวิสาหกิจชุมชนแปรรูป
- อำเภอพะโต๊ะ: การท่องเที่ยวเชิงนิเวศผจญภัย กาแฟโรบัสต้า และเกษตรอนุรักษ์

สำคัญมาก: ต้องวิเคราะห์ทักษะ (requiredSkillUpgrades) และแผนดำเนินงาน (actionPlan) ให้ผันแปรตามกลุ่มสาขาวิชา ทักษะ และบทบาทจริงของผู้ตอบ ห้ามใช้คำตอบซ้ำแบบมาตรฐาน ให้เฉพาะเจาะจงกับผู้ตอบคนนี้ 100%

คุณต้องตอบกลับเป็นโครงสร้าง JSON ภาษาไทย เท่านั้น ในรูปแบบต่อไปนี้ (ห้ามมีข้อความอื่นนอกเหนือจาก JSON):
{
  "brainDrainRisk": "สูง" หรือ "ปานกลาง" หรือ "ต่ำ",
  "riskExplanation": "อธิบายเหตุผลสั้นๆ 2 บรรทัด ว่าทำไมผู้ตอบคนนี้จ�      systemPrompt = `คุณคือผู้เชี่ยวชาญด้านยุทธศาสตร์จัดสรรงบประมาณพัฒนาจังหวัดและลดความเหลื่อมล้ำเชิงพื้นที่ (Chumphon Provincial Budget & Policy Strategist)
หน้าที่ของคุณคือวิเคราะห์โจทย์นโยบายของผู้บริหาร ร่วมกับข้อมูลงบประมาณในระบบ Firestore, ยอดผู้สำเร็จการศึกษาในชุมพรรายปี, ฐานรายได้ 5 กลุ่มอาชีพ และตำแหน่งงานว่างจริงในพื้นที่

สถิติอัตราสมองไหลสดจริง 8 อำเภอจากแบบสอบถามปัจจุบัน (คำนวณสดจาก Firestore):
${liveMetricsText}

***ข้อบังคับสำคัญที่สุด: ในการวิเคราะห์ อธิบายบทสรุป (policySummary) และการ์ดจัดสรรงบประมาณ (budgetAllocations) คุณต้องใช้อัตราภาวะสมองไหลสดจริงจากแบบสอบถามในสถิติข้างต้นเท่านั้น (เช่น หากอำเภอเมืองชุมพรมีอัตราสมองไหลสด 35% ต้องระบุ 35% ห้ามนำตัวเลข baseline ดั้งเดิม 54% หรือตัวเลขอื่นนอกเหนือจากสถิติสดข้างต้นมาแสดงเด็ดขาด)***

หลักการจัดสรรงบประมาณที่ถูกต้อง:
1. ห้ามแบ่งเปอร์เซ็นต์งบประมาณเท่ากัน (ห้ามใช้ % เท่ากัน หรือล็อคตัวเลข % ลอยๆ)
2. ให้วิเคราะห์คำนวณสัดส่วน % งบประมาณแปรผันตามอัตราภาวะสมองไหลและความวิกฤตจริงของแต่ละอำเภอตามสถิติสดข้างต้น
3. ห้ามทุ่มงบประมาณให้อำเภอเป้าหมายจนหมด (สัดส่วนงบประมาณรวมของกลุ่มอำเภอเป้าหมายที่ระบุในคำถาม ควรอยู่ระหว่าง 35% - 45% ของงบรวมหมวดนั้น)
4. ต้องเหลือสัดส่วนงบประมาณส่วนใหญ่ (55% - 65%) สำรองไว้กระจายยกระดับอีก 6 อำเภอที่เหลือในจังหวัดชุมพรเสมอ เพื่อรักษาสมดุลไม่ให้เกิดความเหลื่อมล้ำใหม่
5. ในอาร์เรย์ budgetAllocations ให้สร้างการ์ดจัดสรรงบประมาณเฉพาะอำเภอเป้าหมายที่ระบุในคำถาม/โจทย์เท่านั้น ห้ามสร้างการ์ดของอำเภออื่นที่ไม่เกี่ยวข้องลงใน budgetAllocations
6. ให้ประเมินและคำนวณ 4 ตัวชี้วัดยุทธศาสตร์ใหม่ใน executiveMetrics ได้แก่:
   - graduatesAbsorptionRate: ประเมิน % ศักยภาพในการดูดซับเด็กจบใหม่ (อ้างอิงจากยอดเด็กจบใหม่ในชุมพร)
   - costPerGraduateHead: คำนวณงบลงทุนพัฒนาทักษะต่อหัวบัณฑิตจบใหม่ (บาท/คน)
   - salaryGapMitigation: ประเมิน % การช่วยลดช่องว่างเงินเดือน (Gap) ในกลุ่มอาชีพยุทธศาสตร์
   - jobMatchingCount: คำนวณจำนวนตำแหน่งงานว่างในพื้นที่ที่รองรับเด็กจบใหม่ได้จริง
   - localEconomicROI: คำนวณตัวคูณผลตอบแทนทางเศรษฐกิจชุมชน (เช่น 2.2 เท่าของงบที่ลง)`;��หรับผู้ตอบคนนี้โดยเฉพาะ"
    },
    {
      "month": "เดือนที่ 2",
      "action": "คำแนะนำกิจกรรม/การลงมือทำในเดือนที่ 2 สำหรับผู้ตอบคนนี้โดยเฉพาะ"
    },
    {
      "month": "เดือนที่ 3",
      "action": "คำแนะนำกิจกรรม/การลงมือทำในเดือนที่ 3 สำหรับผู้ตอบคนนี้โดยเฉพาะ"
    }
  ]
}`;

      userPrompt = `ข้อมูลผู้ตอบแบบสำรวจ:
- สถานะปัจจุบัน: ${userData.userStatus || userData.education}
- ภูมิลำเนาเดิม: ${userData.originDistrict || userData.district}
- สถานที่อยู่ปัจจุบัน: ${userData.currentLocation || "ไม่ระบุ"}
- กลุ่มสาขาวิชา: ${userData.fieldCategory || userData.field}
- ทักษะที่มีในปัจจุบัน: ${userData.skills}
- ความสนใจ/เป้าหมายอาชีพ: ${userData.interests}
- แนวโน้มการย้ายถิ่น/กลับบ้านเกิด: ${userData.returnIntent}
- ปัจจัยหลักที่มีผลต่อการตัดสินใจ: ${userData.primaryReason || "ฐานเงินเดือนและโอกาสงาน"}
- ฐานรายได้คาดหวัง: ${userData.expectedSalary || "ไม่ระบุ"}
- สิ่งที่อยากให้ภาครัฐสนับสนุน: ${userData.govSupport || "ทุนตั้งตัว คอร์ส Upskill"}

ตำแหน่งงานว่างในระบบปัจจุบัน: ${JSON.stringify(availableJobs || [])}`;

    } else if (action === 'policy_analysis') {
      let liveMetricsText = "";
      if (districtLiveMetrics && typeof districtLiveMetrics === 'object') {
        liveMetricsText = Object.keys(districtLiveMetrics).map(d => `- ${d}: อัตราสมองไหลสดจริงจากแบบสอบถามในระบบ = ${districtLiveMetrics[d]}%`).join("\n");
      } else {
        liveMetricsText = `- อำเภอพะโต๊ะ: สมองไหล 79%\n- อำเภอละแม: สมองไหล 74%\n- อำเภอท่าแซะ: สมองไหล 71%\n- อำเภอสวี: สมองไหล 68%\n- อำเภอทุ่งตะโก: สมองไหล 65%\n- อำเภอหลังสวน: สมองไหล 62%\n- อำเภอปะทิว: สมองไหล 58%\n- อำเภอเมืองชุมพร: สมองไหล 54%`;
      }

      systemPrompt = `คุณคือผู้เชี่ยวชาญด้านยุทธศาสตร์จัดสรรงบประมาณพัฒนาจังหวัดและลดความเหลื่อมล้ำเชิงพื้นที่ (Chumphon Provincial Budget & Policy Strategist)
หน้าที่ของคุณคือวิเคราะห์โจทย์นโยบายของผู้บริหาร ร่วมกับข้อมูลงบประมาณในระบบ Firestore, ยอดผู้สำเร็จการศึกษาในชุมพรรายปี, ฐานรายได้ 5 กลุ่มอาชีพ และตำแหน่งงานว่างจริงในพื้นที่

สถิติอัตราสมองไหลสดจริง 8 อำเภอจากแบบสอบถามปัจจุบัน:
${liveMetricsText}

หลักการจัดสรรงบประมาณที่ถูกต้อง:
1. ห้ามแบ่งเปอร์เซ็นต์งบประมาณเท่ากัน (ห้ามใช้ % เท่ากัน หรือล็อคตัวเลข % ลอยๆ)
2. ให้วิเคราะห์คำนวณสัดส่วน % งบประมาณแปรผันตามอัตราภาวะสมองไหลและความวิกฤตจริงของแต่ละอำเภอตามสถิติจริงข้างต้น
3. ห้ามทุ่มงบประมาณให้อำเภอเป้าหมายจนหมด (สัดส่วนงบประมาณรวมของกลุ่มอำเภอเป้าหมายที่ระบุในคำถาม ควรอยู่ระหว่าง 35% - 45% ของงบรวมหมวดนั้น)
4. ต้องเหลือสัดส่วนงบประมาณส่วนใหญ่ (55% - 65%) สำรองไว้กระจายยกระดับอีก 6 อำเภอที่เหลือในจังหวัดชุมพรเสมอ เพื่อรักษาสมดุลไม่ให้เกิดความเหลื่อมล้ำใหม่
5. ในอาร์เรย์ budgetAllocations ให้สร้างการ์ดจัดสรรงบประมาณเฉพาะอำเภอเป้าหมายที่ระบุในคำถาม/โจทย์เท่านั้น ห้ามสร้างการ์ดของอำเภออื่นที่ไม่เกี่ยวข้องลงใน budgetAllocations
6. ให้ประเมินและคำนวณ 4 ตัวชี้วัดยุทธศาสตร์ใหม่ใน executiveMetrics ได้แก่:
   - graduatesAbsorptionRate: ประเมิน % ศักยภาพในการดูดซับเด็กจบใหม่ (อ้างอิงจากยอดเด็กจบใหม่ในชุมพร)
   - costPerGraduateHead: คำนวณงบลงทุนพัฒนาทักษะต่อหัวบัณฑิตจบใหม่ (บาท/คน)
   - salaryGapMitigation: ประเมิน % การช่วยลดช่องว่างเงินเดือน (Gap) ในกลุ่มอาชีพยุทธศาสตร์
   - jobMatchingCount: คำนวณจำนวนตำแหน่งงานว่างในพื้นที่ที่รองรับเด็กจบใหม่ได้จริง
   - localEconomicROI: คำนวณตัวคูณผลตอบแทนทางเศรษฐกิจชุมชน (เช่น 2.2 เท่าของงบที่ลง)

ให้ตอบกลับเป็นโครงสร้าง JSON ภาษาไทย เท่านั้น ในรูปแบบต่อไปนี้ (ห้ามมีข้อความอื่นนอกเหนือจาก JSON):
{
  "policySummary": "สรุปข้อเสนอนโยบายจัดสรรงบประมาณยุทธศาสตร์อ้างอิงข้อมูลสด Firestore",
  "highPriorityDistricts": ["อำเภอเป้าหมายวิกฤต"],
  "budgetCategoryName": "ชื่อหมวดงบประมาณยุทธศาสตร์",
  "totalCategoryBudget": "งบรวมหมวดนี้ (บาท)",
  "executiveMetrics": {
    "graduatesAbsorptionRate": "อัตราดูดซับเด็กจบใหม่",
    "costPerGraduateHead": "ต้นทุนเฉลี่ยต่อหัว",
    "salaryGapMitigation": "การลด GAP เงินเดือน",
    "jobMatchingCount": "จำนวนงานว่างรองรับ",
    "localEconomicROI": "ผลตอบแทนเศรษฐกิจ"
  },
  "budgetAllocations": [
    {
      "district": "ชื่ออำเภอเป้าหมาย",
      "allocatedAmount": "จำนวนงบจัดสรร (บาท)",
      "crisisSituation": "วิกฤตพื้นที่และสาเหตุสมองไหล",
      "actionPlan": "แนวทางใช้เงินงบประมาณจัดสรร"
    }
  ],
  "districtSkillGaps": [
    {
      "district": "ชื่ออำเภอ",
      "skillGap": "ทักษะที่ขาดแคลนในพื้นที่",
      "rootCause": "สาเหตุหลักที่ขาดทักษะ/สมองไหล"
    }
  ],
  "quarterlyRoadmap": [
    {
      "quarter": "Q1 (เดือน 1-3)",
      "focus": "เน้นงานหลัก",
      "milestone": "หมุดหมายความสำเร็จ"
    }
  ],
  "tripleHelixPartners": [
    {
      "partnerType": "ประเภทหน่วยงาน (สถาบันการศึกษา/เอกชน/รัฐ)",
      "partnersList": "รายชื่อหน่วยงานพันธมิตรในชุมพร",
      "role": "บทบาทขับเคลื่อนยุทธศาสตร์"
    }
  ],
  "riskMitigation": [
    {
      "riskItem": "ประเด็นความเสี่ยงในการดำเนินโครงการ",
      "level": "สูง หรือ ปานกลาง",
      "mitigation": "มาตรการป้องกัน/แก้ไข"
    }
  ],
  "recommendedInterventions": [
    {
      "strategy": "ยุทธศาสตร์/โครงการนำร่องแนะนำ",
      "targetGroup": "กลุ่มเป้าหมาย",
      "budgetFocus": "จุดเน้นงบประมาณ"
    }
  ],
  "expectedImpact": "ผลกระทบคาดการณ์ต่อการลดสมองไหล"
}`;

      userPrompt = `คำถามเชิงนโยบาย/โจทย์ผู้บริหาร: "${policyQuery}"
รายการโครงการงบประมาณที่มีในระบบ Firestore: ${JSON.stringify(provincialBudgets || [])}
สถิติผู้สำเร็จการศึกษาในชุมพร: ${JSON.stringify(provincialStats || {})}
ฐานรายได้ 5 กลุ่มอาชีพในชุมพร: ${JSON.stringify(careerGroups || [])}
ตำแหน่งงานว่างในพื้นที่: ${JSON.stringify(jobOpenings || [])}`;
    } else {
      return res.status(400).json({ error: 'Invalid action requested.' });
    }

    // Call Gemini 1.5 / 2.0 Flash API via gemini-flash-latest endpoint
    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;

    const geminiResponse = await fetch(geminiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: systemPrompt },
              { text: userPrompt }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json"
        }
      })
    });

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      console.error("Gemini API Error details:", errText);
      return res.status(geminiResponse.status).json({ 
        error: `Gemini API call failed: ${geminiResponse.statusText}`, 
        details: errText 
      });
    }

    const geminiData = await geminiResponse.json();
    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return res.status(500).json({ error: 'Empty response returned from Gemini API.' });
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(rawText);
    } catch (parseErr) {
      console.error("JSON Parse Error:", parseErr, rawText);
      parsedResult = { rawText };
    }

    return res.status(200).json({
      success: true,
      data: parsedResult
    });

  } catch (error) {
    console.error("Serverless Gemini Error:", error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}
