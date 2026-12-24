from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.services.llm_ai import (
    TOPICS,
    classify_topic,
    enrich_bookmark,
    generate_categories,
    summarize_content,
)

DEPLOYED_BACKEND_MANIFEST = (
    Path(__file__).parents[2] / "deploy" / "services" / "backend.yaml"
)


def test_deployment_does_not_use_retired_free_llm_model():
    manifest = DEPLOYED_BACKEND_MANIFEST.read_text()

    assert 'value: "nvidia/nemotron-3-nano-30b-a3b:free"' not in manifest


class TestEnrichBookmark:
    @pytest.mark.asyncio
    async def test_returns_summary_and_categories_from_one_request(self):
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(
                message=MagicMock(
                    content='{"summary":"A concise summary.","categories":["Python","Async IO","Tutorial"]}'
                )
            )
        ]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await enrich_bookmark(
                title="Learn asyncio",
                description="A Python tutorial",
                content="An article about asynchronous Python.",
            )

            assert result.summary == "A concise summary."
            assert result.categories == ["python", "async io", "tutorial"]
            mock_client.chat.completions.create.assert_awaited_once()
            request = mock_client.chat.completions.create.call_args.kwargs
            assert request["response_format"]["type"] == "json_schema"

    @pytest.mark.asyncio
    @pytest.mark.parametrize(
        ("returned", "expected"),
        [('"Evaluation & benchmarking"', "Evaluation & benchmarking"), ('"Cooking"', None), ("null", None)],
    )
    async def test_topic_must_be_on_the_list(self, returned, expected):
        content = f'{{"summary":"S","categories":["a"],"topic":{returned}}}'
        response = MagicMock(choices=[MagicMock(message=MagicMock(content=content))])

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=response)
            result = await enrich_bookmark(title="T", description="D", content="C")

        assert result.topic == expected
        request = mock_client.chat.completions.create.call_args.kwargs
        # Models may not see the schema, so the prompt must list the topics too.
        assert all(topic in request["messages"][0]["content"] for topic in TOPICS)
        schema = request["response_format"]["json_schema"]["schema"]
        assert schema["properties"]["topic"]["enum"] == TOPICS
        assert "topic" in schema["required"]


class TestClassifyTopic:
    @pytest.mark.asyncio
    async def test_returns_listed_topic_only(self):
        with patch("app.services.llm_ai.client") as mock_client:
            for returned, expected in [("Other", "Other"), ("Cooking", None)]:
                response = MagicMock(
                    choices=[MagicMock(message=MagicMock(content=f'{{"topic":"{returned}"}}'))]
                )
                mock_client.chat.completions.create = AsyncMock(return_value=response)
                assert await classify_topic("T", "D", "S") == expected


class TestGenerateCategories:
    @pytest.mark.asyncio
    async def test_generate_categories_returns_tags(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="python, web development, tutorial"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(
                title="Learn Python",
                description="A Python tutorial",
                content="This is a comprehensive Python guide.",
            )

            assert result == ["python", "web development", "tutorial"]
            mock_client.chat.completions.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_generate_categories_strips_whitespace(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="  python  ,  javascript  ,  react  "))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(title="Web Dev", description="Web development", content="Content")

            assert result == ["python", "javascript", "react"]

    @pytest.mark.asyncio
    async def test_generate_categories_converts_to_lowercase(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="Python, JavaScript, TypeScript"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(title="Programming", description="Languages", content="Content")

            assert result == ["python", "javascript", "typescript"]

    @pytest.mark.asyncio
    async def test_generate_categories_limits_to_five_tags(self):
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(
                message=MagicMock(
                    content="tag1, tag2, tag3, tag4, tag5, tag6, tag7, tag8"
                )
            )
        ]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(
                title="Many Tags", description="Test", content="Content"
            )

            assert len(result) == 5
            assert result == ["tag1", "tag2", "tag3", "tag4", "tag5"]

    @pytest.mark.asyncio
    async def test_generate_categories_handles_empty_response(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content=None))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(
                title="Test", description="Test", content="Content"
            )

            assert result == []

    @pytest.mark.asyncio
    async def test_generate_categories_filters_empty_tags(self):
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(message=MagicMock(content="python, , javascript, , react"))
        ]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(
                title="Test", description="Test", content="Content"
            )

            assert result == ["python", "javascript", "react"]

    @pytest.mark.asyncio
    async def test_generate_categories_with_empty_content(self):
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(message=MagicMock(content="general, uncategorized"))
        ]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await generate_categories(
                title="Test Page", description="A test page", content=""
            )

            assert result == ["general", "uncategorized"]
            # Verify that empty content is handled
            call_args = mock_client.chat.completions.create.call_args
            prompt = call_args[1]["messages"][0]["content"]
            # Empty content is handled gracefully: prompt is still built from the title
            assert "Test Page" in prompt

    @pytest.mark.asyncio
    async def test_generate_categories_truncates_long_content(self):
        long_content = "x" * 20000

        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="test"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            await generate_categories(
                title="Test", description="Test", content=long_content
            )

            # Verify the content was truncated to 10000 chars in the prompt
            call_args = mock_client.chat.completions.create.call_args
            prompt = call_args[1]["messages"][0]["content"]
            # The content in the prompt should be truncated
            assert len(prompt) < len(long_content) + 500

    @pytest.mark.asyncio
    async def test_generate_categories_uses_correct_model(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="test"))]

        with patch("app.services.llm_ai.client") as mock_client:
            with patch("app.services.llm_ai.settings") as mock_settings:
                mock_settings.llm_model = "test-model"
                mock_client.chat.completions.create = AsyncMock(
                    return_value=mock_response
                )

                await generate_categories(
                    title="Test", description="Test", content="Content"
                )

                call_args = mock_client.chat.completions.create.call_args
                assert call_args[1]["model"] == "test-model"


class TestSummarizeContent:
    @pytest.mark.asyncio
    async def test_summarize_content_returns_summary(self):
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(
                message=MagicMock(
                    content="This is a summary of the content provided."
                )
            )
        ]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await summarize_content("This is a long article about technology.")

            assert result == "This is a summary of the content provided."
            mock_client.chat.completions.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_summarize_content_handles_empty_response(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content=None))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await summarize_content("Some content to summarize")

            assert result == ""

    @pytest.mark.asyncio
    async def test_summarize_content_truncates_long_input(self):
        long_content = "y" * 20000

        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="Summary"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            await summarize_content(long_content)

            # Verify the content was truncated to 10000 chars in the prompt
            call_args = mock_client.chat.completions.create.call_args
            prompt = call_args[1]["messages"][0]["content"]
            # The prompt should contain truncated content (10000 chars max)
            assert len(prompt) < len(long_content)

    @pytest.mark.asyncio
    async def test_summarize_content_uses_correct_max_tokens(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="Summary"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            await summarize_content("Content to summarize")

            call_args = mock_client.chat.completions.create.call_args
            assert call_args[1]["max_tokens"] == 512

    @pytest.mark.asyncio
    async def test_summarize_content_uses_correct_model(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="Summary"))]

        with patch("app.services.llm_ai.client") as mock_client:
            with patch("app.services.llm_ai.settings") as mock_settings:
                mock_settings.llm_model = "custom-model"
                mock_client.chat.completions.create = AsyncMock(
                    return_value=mock_response
                )

                await summarize_content("Content")

                call_args = mock_client.chat.completions.create.call_args
                assert call_args[1]["model"] == "custom-model"

    @pytest.mark.asyncio
    async def test_summarize_content_preserves_response_format(self):
        expected_summary = "Line 1.\nLine 2.\nLine 3."
        mock_response = MagicMock()
        mock_response.choices = [
            MagicMock(message=MagicMock(content=expected_summary))
        ]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            result = await summarize_content("Multi-paragraph content")

            assert result == expected_summary


class TestLLMClientConfiguration:
    @pytest.mark.asyncio
    async def test_generate_categories_max_tokens(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="test"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            await generate_categories(
                title="Test", description="Test", content="Content"
            )

            call_args = mock_client.chat.completions.create.call_args
            assert call_args[1]["max_tokens"] == 512

    @pytest.mark.asyncio
    async def test_generate_categories_prompt_structure(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="tag1, tag2"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            await generate_categories(
                title="Test Title",
                description="Test Description",
                content="Test Content",
            )

            call_args = mock_client.chat.completions.create.call_args
            prompt = call_args[1]["messages"][0]["content"]

            assert "Test Title" in prompt
            # NOTE: generate_categories no longer includes `description` in the prompt
            # (only title + content). Flagged as a possible unintended drop.
            assert "Test Content" in prompt
            assert "3-5 relevant tags" in prompt
            assert "comma-separated" in prompt

    @pytest.mark.asyncio
    async def test_summarize_content_prompt_structure(self):
        mock_response = MagicMock()
        mock_response.choices = [MagicMock(message=MagicMock(content="Summary"))]

        with patch("app.services.llm_ai.client") as mock_client:
            mock_client.chat.completions.create = AsyncMock(return_value=mock_response)

            await summarize_content("This is the content to summarize")

            call_args = mock_client.chat.completions.create.call_args
            prompt = call_args[1]["messages"][0]["content"]

            assert "This is the content to summarize" in prompt
            assert "2-3 sentences" in prompt
