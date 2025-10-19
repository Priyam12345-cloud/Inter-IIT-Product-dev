# 🚀 Quick Start Guide

## Seeing All Pages in 60 Seconds

### Step 1: Start the App
```bash
npm run dev
```

### Step 2: You'll See the Dashboard Upload Screen
Since `isAuthenticated` is set to `true` in `/App.tsx`, you'll skip login and go directly to the upload screen.

**What you see:**
- Welcome message
- File upload zone (drag & drop)
- "Load Demo Match (MI vs CSK)" button
- 3 feature cards (ML, Constraints, Explainability)

### Step 3: Load Demo Data
Click the **"Load Demo Match (MI vs CSK)"** button

**What happens:**
1. Button shows spinner: "Loading..."
2. 1.5 second wait (simulated processing)
3. Console logs appear (check browser DevTools)
4. Success toast: "Demo match loaded successfully!"

### Step 4: View Results Tabs

You should now see:

#### **Match Summary Header**
- "Indian Premier League"  
- Date: 2025-04-15  
- Venue: Wankhede Stadium
- Teams: Mumbai Indians vs Chennai Super Kings

#### **Three Tabs:**

**Tab 1: Recommended XI** (default)
- Key Insights panel (top)
- Budget & Rules panel
- 11 player cards in grid
- Each card expandable for attribution chart

**Tab 2: All Players**
- Click second tab
- See all 22 players from both teams
- Table with Name, Team, Role, Predicted FP, Credits, Selected
- Sortable columns

**Tab 3: Constraints**  
- Click third tab
- Budget rule compliance (96.55 / 100)
- Role distribution (WK: 2, BAT: 4, AR: 2, BOWL: 3)
- Team split visualization (MI: 6, CSK: 5)

---

## 🔍 Troubleshooting

### "I clicked Load Demo but nothing happened"

**Check 1: Browser Console**
Open DevTools (F12) → Console tab → Look for:
```
Processing match data...
Teams: ["Mumbai Indians", "Chennai Super Kings"]
Total players found: 22
Solving for optimal XI...
Solver result: true
Setting selected XI with 11 players
Match data processed successfully!
```

**Check 2: State Debug Panel**
Look for yellow debug panel at top of page:
```
Current State: ✅ Results Ready | Players: 22 | Selected: 11
```

If it says `📤 Awaiting Upload`, the state didn't update.

**Check 3: React State**
Console should show:
```
=== STATE UPDATE ===
Match Data: true
Selected XI: true  
All Players: 22
Processing: false
===================
```

### "I see the spinner but it never stops"

**Possible causes:**
1. JavaScript error in processMatchData()
2. Constraints solver failed
3. State update blocked

**Solution:**
1. Check console for red errors
2. Refresh page (Ctrl+R)
3. Clear browser cache

### "Results show but tabs are empty"

**Check:**
1. Click between tabs to trigger re-render
2. Check console for component errors
3. Verify `selectedXI` is not null

---

## 📂 File Upload Testing

### Option 1: Use Demo Button
✅ Easiest - just click "Load Demo Match"

### Option 2: Upload Real JSON
1. Prepare a Cricsheet-format JSON file
2. Drag file to upload zone OR click to browse
3. Wait for processing
4. View results

**Required JSON structure:**
```json
{
  "info": {
    "teams": ["Team A", "Team B"],
    "players": {
      "Team A": ["Player 1", "Player 2", ...],
      "Team B": ["Player 11", "Player 12", ...]
    },
    "registry": {
      "people": {
        "Player 1": "player-1-id",
        "Player 2": "player-2-id",
        ...
      }
    }
  },
  "innings": []
}
```

---

## 🎯 Expected Behavior Checklist

After clicking "Load Demo Match":

- [ ] Button changes to "Loading..." with spinner (1.5s)
- [ ] Console shows processing logs
- [ ] Toast notification: "Demo match loaded successfully!"
- [ ] Screen transitions from upload to results
- [ ] Match summary header visible
- [ ] Tabs navigation visible (3 tabs)
- [ ] Recommended XI tab shows 11 player cards
- [ ] Budget panel shows 96.55 / 100
- [ ] Debug panel shows "✅ Results Ready"

---

## 🔑 Key State Variables

Monitor these in React DevTools:

1. **processing**: Should be `false` after load
2. **selectedXI**: Should be object with 11 players
3. **matchData**: Should be object with teams/players
4. **allPlayers**: Should be array of 22 players
5. **playersWithAttribution**: Should be array of 11

---

## 🎨 Visual Verification

### Upload Screen
- White background
- Centered content
- Dashed border upload zone
- Blue demo button

### Results Screen  
- Match header with gradient background
- Three-tab layout
- Player cards in grid (3-4 columns on desktop)
- Color-coded role badges
- Green progress bars

---

## 💡 Quick Tips

1. **Reset everything:** Click "New Match" button (top right)
2. **See raw data:** Click "Export" to download selected XI as JSON
3. **Toggle login:** Change `isAuthenticated` in App.tsx to `false`
4. **Remove debug panel:** Delete the yellow Card in Dashboard.tsx line 308
5. **Check mobile:** Resize browser to see responsive layout

---

## 📞 Still Having Issues?

### Debug Checklist:
```
□ npm install completed successfully
□ npm run dev started without errors  
□ Browser console has no red errors
□ React DevTools shows components mounted
□ Network tab shows no failed requests
□ localStorage cleared (if needed)
□ Hard refresh attempted (Ctrl+Shift+R)
```

### Console Commands for Debugging:
```javascript
// In browser console after clicking Load Demo:

// Check if state updated
console.log('Processing:', document.querySelector('[data-processing]'))
console.log('Selected XI:', document.querySelector('[data-selected]'))

// Force re-render
window.location.reload()
```

---

## ✅ Success Indicators

You know it's working when you see:

1. ✅ Yellow debug panel shows "Results Ready"
2. ✅ Match summary header displays team names
3. ✅ Tab navigation is clickable
4. ✅ 11 player cards visible in grid
5. ✅ Budget shows "96.55 / 100"
6. ✅ All Players tab shows 22 rows
7. ✅ Constraints tab shows green checkmarks
8. ✅ Console has no errors

---

## 🎬 Video Walkthrough (Text Description)

**0:00** - App loads → Upload screen visible  
**0:02** - Hover over "Load Demo Match" button  
**0:03** - Click button → Spinner appears  
**0:04-0:05** - Processing logs in console  
**0:06** - Toast notification slides in  
**0:07** - Screen transitions to results  
**0:08** - Match header appears with team names  
**0:09** - Recommended XI tab shows 11 cards  
**0:12** - Click player card to expand attribution  
**0:15** - Bar chart appears showing SHAP values  
**0:18** - Click "All Players" tab  
**0:20** - Table with 22 players loads  
**0:23** - Click "Constraints" tab  
**0:25** - Budget and role compliance visible  
**0:28** - Click "New Match" to reset  
**0:30** - Back to upload screen

---

**Total Time to Test All Features: < 1 minute** ⏱️

---

## 📊 What Each Page Actually Does

| Page | Purpose | Key Actions |
|------|---------|-------------|
| Login | Authentication | Enter credentials (bypassed) |
| Upload | Data input | Drag file or load demo |
| Recommended XI | Show optimal team | View selections, attributions |
| All Players | Squad overview | Compare all options |
| Constraints | Rule compliance | Verify budget/role rules |

---

**Ready to test?** Just run `npm run dev` and click "Load Demo Match"! 🚀

The entire flow should work automatically with the embedded demo data. If you see the results dashboard with tabs, everything is working correctly! ✅
