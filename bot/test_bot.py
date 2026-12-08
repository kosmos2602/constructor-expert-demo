import unittest
from unittest.mock import Mock, patch
import bot

class WelcomeTest(unittest.TestCase):
    def setUp(self):
        self.api = Mock()

    def test_start_renders_both_buttons(self):
        bot.handle(self.api, {"message": {"chat": {"type": "private", "id": 5}, "text": "/start reel"}})
        method, payload = self.api.call_args.args
        self.assertEqual(method, "sendMessage")
        self.assertEqual(payload["chat_id"], 5)
        self.assertIn("Открыть витрину", payload["text"])
        self.assertEqual(payload["reply_markup"]["inline_keyboard"], [
            [{"text": "О приложении", "url": bot.PRESENTATION}],
            [{"text": "PDF-версия", "callback_data": "expert_pdf"}],
        ])

    def test_pdf_button_sends_document(self):
        bot.handle(self.api, {"callback_query": {"id": "test", "data": "expert_pdf",
            "from": {"id": 5}, "message": {"chat": {"type": "private", "id": 5}}}})
        self.assertEqual(self.api.call_args_list[0].args[0], "answerCallbackQuery")
        self.api.assert_called_with("sendDocument", {"chat_id": 5}, document=bot.PDF)
        self.assertTrue(bot.PDF.read_bytes().startswith(b"%PDF-"))

    def test_group_and_other_messages_ignored(self):
        for kind, text in [("group", "/start"), ("private", "привет"), ("private", "/starter")]:
            bot.handle(self.api, {"message": {"chat": {"type": kind, "id": 5}, "text": text}})
        self.api.assert_not_called()

    def test_wrong_bot_is_rejected(self):
        with patch.dict("os.environ", {"EXPERT_DEMO_BOT_TOKEN": "123:fake"}), patch.object(bot, "api_call", return_value={"username":"other_bot"}) as api:
            with self.assertRaisesRegex(SystemExit, "not for @aaexpert_bot"):
                bot.main()
            self.assertEqual(api.call_count, 1)

    def test_existing_webhook_is_left_untouched(self):
        with patch.dict("os.environ", {"EXPERT_DEMO_BOT_TOKEN": "123:fake"}), patch.object(bot, "api_call", side_effect=[{"username":bot.USERNAME}, {"url":"https://example.test"}]) as api:
            with self.assertRaisesRegex(SystemExit, "webhook"):
                bot.main()
            self.assertEqual([x.args[1] for x in api.call_args_list], ["getMe", "getWebhookInfo"])

if __name__ == "__main__":
    unittest.main()
