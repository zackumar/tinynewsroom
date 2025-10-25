import { database } from '~/database/context';
import * as schema from '~/database/schema';

import type { Route } from './+types/home';
import { broadcast } from './stream';
import { useSSE } from '~/hooks/useSSE';
import { useEffect, useState } from 'react';
import { Form, useNavigation } from 'react-router';

export function meta({}: Route.MetaArgs) {
  return [
    { title: 'tinynewsroom' },
    { name: 'description', content: 'Welcome to tinynewsroom!' },
  ];
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  let name = formData.get('name');
  let email = formData.get('author');
  if (typeof name !== 'string' || typeof email !== 'string') {
    return { guestBookError: 'Name and email are required' };
  }

  name = name.trim();
  email = email.trim();
  if (!name || !email) {
    return { guestBookError: 'Name and email are required' };
  }

  const db = database();
  try {
    const entry = await db
      .insert(schema.guestBook)
      .values({ name, email })
      .returning({ id: schema.guestBook.id, name: schema.guestBook.name });
    broadcast(entry[0], 'guestBook');
  } catch (error) {
    console.log(error);
    return { guestBookError: 'Error adding to guest book' };
  }
}

export async function loader({ context }: Route.LoaderArgs) {
  const db = database();

  const guestBook = await db.query.guestBook.findMany({
    columns: {
      id: true,
      name: true,
    },
  });

  return {
    guestBook,
    message: context.VALUE_FROM_EXPRESS,
  };
}

export default function Home({ actionData, loaderData }: Route.ComponentProps) {
  const [guestBook, setGuestBook] = useState(loaderData.guestBook);
  const navigation = useNavigation();
  const { last } = useSSE<{ id: number; name: string }>('/stream', {
    event: 'guestBook',
  });

  useEffect(() => {
    setGuestBook((prev) => {
      if (last && !prev.find((entry) => entry.id === last.id)) {
        return [last, ...prev];
      }
      return prev;
    });
  }, [last]);

  return (
    <main>
      <section>
        <Form
          method="post"
          className="space-y-4 w-full max-w-lg"
          onSubmit={(event) => {
            if (navigation.state === 'submitting') {
              event.preventDefault();
            }
            const form = event.currentTarget;
            requestAnimationFrame(() => {
              form.reset();
            });
          }}
        >
          <input
            name="name"
            placeholder="Headline"
            required
            className="w-full dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:focus:ring-blue-500 h-10 px-3 rounded-lg border border-gray-200 focus:ring-1 focus:ring-blue-500"
          />
          <input
            name="author"
            placeholder="Author"
            defaultValue="Anonymous"
            className="w-full dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:focus:ring-blue-500 h-10 px-3 rounded-lg border border-gray-200 focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={navigation.state === 'submitting'}
            className="w-full h-10 px-3 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
          >
            Submit
          </button>
          {actionData?.guestBookError && (
            <p className="text-red-500 dark:text-red-400">
              {actionData.guestBookError}
            </p>
          )}
        </Form>
      </section>
    </main>
  );
}
