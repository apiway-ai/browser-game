# Smart apps — the app proposes, it does not only ask

Every Apiway app is smart by default: forms, request steps, bots and dashboards save the person's
work instead of adding to it. Build every feature against this checklist.

1. **Propose a solution with a reason instead of an empty question.** Offer a ready answer the person
   confirms or changes: "By the date of birth this is the Juniors category — correct?", "Four
   participants fit the Group nomination", "Coaches usually add a second programme — add one?". The
   app's AI suggests the next step instead of waiting.

2. **Never ask what can be computed.** A category from the date of birth, a total from the rows, a
   deadline from the event date, a city from the phone code — compute it and show it.

3. **Remember the person.** On a second visit the fields they filled last time are filled again, and
   the app offers "repeat last time?" for anything they send regularly.

4. **Lists and calendars over free input, checked on the spot.** A choice from a list, a date picker,
   a phone field with its format. Check each field as it is filled and say in words what to fix; an
   invalid field keeps a red border until it is edited.

5. **Long input goes step by step or into its own form.** Never 70 questions in a row. On the web —
   steps with progress; in a Telegram bot — a Telegram Mini App (a web form inside the chat) instead
   of one message per field.

6. **A sent document, photo or screenshot fills the same fields.** When someone uploads a filled form,
   a scan or a screenshot, the app's AI puts it into the same fields, and the person confirms or
   corrects them. One set of data, whichever way it came in.

7. **After sending — a summary, a number and a status.** Show what was sent, give it a number
   (a request, an order), show its status (new / accepted / needs changes) and let the person change
   it until the deadline.

8. **Deadlines work by themselves.** Remind the people who started but did not finish; close the
   form after the deadline and say so on the form.

9. **The owner sees everything in one table.** Everything that came in — with filters, search,
   export (Excel, and the owner's own form when there is one) and a notification when something new
   arrives.

10. **AI, emails and SMS go through the Apiway SDK.** `apiway.ai`, `apiway.email`, `apiway.sms` —
    billed to the owner's Apiway credits. Never a provider key in the code for these.
