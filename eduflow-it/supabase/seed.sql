-- Reference data. People are created by signing in (the first account becomes admin).
insert into public.categories (name, tag_color) values
  ('AI & Data Science', 'blue'),
  ('Cloud & DevOps', 'amber'),
  ('Bảo mật & An toàn thông tin', 'violet'),
  ('Phát triển Web & Mobile', 'rose'),
  ('Data Engineering', 'emerald'),
  ('QA & Automation', 'rose')
on conflict (name) do nothing;

insert into public.review_criteria (name, description, weight, sort_order) values
  ('Nhu cầu thị trường', 'Mức độ cấp thiết, quy mô học viên tiềm năng.', 25, 1),
  ('Chất lượng đề cương & đầu ra', 'Năng lực đầu ra rõ ràng, cấu trúc học phần hợp lý.', 25, 2),
  ('Tỷ lệ thực hành', 'Lab thực tế chiếm tối thiểu 60% thời lượng.', 20, 3),
  ('Khả thi giảng viên / nguồn lực', 'Có giảng viên, hạ tầng lab sẵn sàng.', 15, 4),
  ('Hiệu quả kinh doanh', 'Doanh thu kỳ vọng, khả năng tái sử dụng.', 15, 5);
